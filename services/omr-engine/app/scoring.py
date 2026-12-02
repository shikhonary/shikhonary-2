from __future__ import annotations

import base64
import math
from dataclasses import dataclass
from typing import Optional

import cv2
import numpy as np

from .config import settings
from .templates import (
    CANONICAL_HEIGHT_PX,
    CANONICAL_WIDTH_PX,
    OPTION_LABELS_BN,
    SET_LABELS_BN,
    BubbleSpec,
    OmrTemplateSpec,
    mm_to_px_len,
    mm_to_px_x,
    mm_to_px_y,
)

# Pre-cached circular masks keyed by (patch_radius_px, bubble_radius_px)
_MASK_CACHE: dict[tuple[int, float], tuple[np.ndarray, np.ndarray]] = {}


def _get_masks(patch_r: int, bubble_r_px: float) -> tuple[np.ndarray, np.ndarray]:
    key = (patch_r, round(bubble_r_px, 1))
    cached = _MASK_CACHE.get(key)
    if cached is not None:
        return cached

    size = 2 * patch_r + 1
    yy, xx = np.ogrid[:size, :size]
    dist2 = (xx - patch_r) ** 2 + (yy - patch_r) ** 2

    inner_r = max(4.0, 0.66 * bubble_r_px)
    ann_in = 1.22 * bubble_r_px
    ann_out = min(float(patch_r), 1.68 * bubble_r_px)

    inner_mask = dist2 <= (inner_r ** 2)
    annulus_mask = (dist2 >= (ann_in ** 2)) & (dist2 <= (ann_out ** 2))

    _MASK_CACHE[key] = (inner_mask, annulus_mask)
    return inner_mask, annulus_mask


def _encode_jpeg_b64(img_bgr: np.ndarray, max_width: Optional[int] = None, quality: int = 78) -> str:
    target = img_bgr
    if max_width is not None and img_bgr.shape[1] > max_width:
        scale = max_width / float(img_bgr.shape[1])
        target = cv2.resize(
            img_bgr,
            (max_width, max(1, int(img_bgr.shape[0] * scale))),
            interpolation=cv2.INTER_AREA,
        )
    ok, buf = cv2.imencode(".jpg", target, [int(cv2.IMWRITE_JPEG_QUALITY), quality])
    if not ok:
        return ""
    return base64.b64encode(buf.tobytes()).decode("ascii")


def _prepare_illumination_layers(warped_bgr: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    gray = cv2.cvtColor(warped_bgr, cv2.COLOR_BGR2GRAY)
    # Kernel must be >3x wider than max bubble diameter (~49px) so solid filled bubbles stay dark
    bg = cv2.GaussianBlur(gray, (151, 151), 0)
    norm = np.clip(
        (gray.astype(np.float32) / np.maximum(bg.astype(np.float32), 18.0)) * 245.0,
        0,
        255,
    ).astype(np.uint8)
    binary = cv2.adaptiveThreshold(
        norm,
        255,
        cv2.ADAPTIVE_THRESH_GAUSSIAN_C,
        cv2.THRESH_BINARY_INV,
        115,
        14,
    )
    return norm, binary


def _find_timing_offset(
    binary: np.ndarray,
    expected_cx: float,
    expected_cy: float,
    search_x: int = 16,
    search_y: int = 16,
) -> Optional[tuple[float, float]]:
    h, w = binary.shape[:2]
    x0 = max(0, int(round(expected_cx)) - search_x)
    y0 = max(0, int(round(expected_cy)) - search_y)
    x1 = min(w, int(round(expected_cx)) + search_x + 1)
    y1 = min(h, int(round(expected_cy)) + search_y + 1)
    if x1 <= x0 or y1 <= y0:
        return None

    roi = binary[y0:y1, x0:x1]
    num_labels, _, stats, centroids = cv2.connectedComponentsWithStats(roi, connectivity=8)
    best_dist = 1e9
    best_offset: Optional[tuple[float, float]] = None
    local_cx = expected_cx - x0
    local_cy = expected_cy - y0

    for lbl in range(1, num_labels):
        area = int(stats[lbl, cv2.CC_STAT_AREA])
        bw = int(stats[lbl, cv2.CC_STAT_WIDTH])
        bh = int(stats[lbl, cv2.CC_STAT_HEIGHT])
        if area < 45 or area > 2200 or bw < 10 or bh < 5:
            continue
        cx_c, cy_c = centroids[lbl]
        dx = float(cx_c - local_cx)
        dy = float(cy_c - local_cy)
        dist = dx * dx + dy * dy
        if dist < best_dist and abs(dx) <= 12.0 and abs(dy) <= 12.0:
            best_dist = dist
            best_offset = (dx, dy)

    return best_offset


def _estimate_column_offsets(
    binary: np.ndarray, spec: OmrTemplateSpec
) -> dict[int, tuple[float, float, float]]:
    """
    Returns per-column micro-alignment: col_idx -> (dx, dy_top, dy_slope_per_row).
    """
    result: dict[int, tuple[float, float, float]] = {}
    for tm in spec.timing_marks:
        bar = tm.top_bar
        bar_cx = mm_to_px_x(bar.x_mm + bar.width_mm * 0.5)
        bar_cy = mm_to_px_y(bar.y_mm + bar.height_mm * 0.5)
        top_off = _find_timing_offset(binary, bar_cx, bar_cy, search_x=18, search_y=18)
        dx = top_off[0] if top_off is not None else 0.0
        dy_top = top_off[1] if top_off is not None else 0.0

        tick_samples: list[tuple[int, float]] = []
        for tick_spec in tm.row_ticks:
            tick = tick_spec.rect
            tcx = mm_to_px_x(tick.x_mm + tick.width_mm * 0.5)
            tcy = mm_to_px_y(tick.y_mm + tick.height_mm * 0.5)
            off = _find_timing_offset(binary, tcx, tcy, search_x=14, search_y=14)
            if off is not None:
                tick_samples.append((tick_spec.row_in_column, off[1]))

        dy_slope = 0.0
        if len(tick_samples) >= 2:
            r0, y0_off = tick_samples[0]
            r1, y1_off = tick_samples[-1]
            if r1 > r0:
                dy_slope = max(-0.4, min(0.4, (y1_off - y0_off) / float(r1 - r0)))
                dy_top = 0.5 * dy_top + 0.5 * (y0_off - r0 * dy_slope)

        result[tm.column_index] = (
            max(-10.0, min(10.0, dx)),
            max(-10.0, min(10.0, dy_top)),
            dy_slope,
        )
    return result


def _score_bubble(
    norm: np.ndarray,
    binary: np.ndarray,
    cx_px: float,
    cy_px: float,
    r_px: float,
) -> float:
    h, w = norm.shape[:2]
    patch_r = max(10, int(math.ceil(1.70 * r_px)))
    cx_i = int(round(cx_px))
    cy_i = int(round(cy_px))

    if cx_i - patch_r < 0 or cy_i - patch_r < 0 or cx_i + patch_r >= w or cy_i + patch_r >= h:
        return 0.0

    norm_patch = norm[cy_i - patch_r : cy_i + patch_r + 1, cx_i - patch_r : cx_i + patch_r + 1]
    bin_patch = binary[cy_i - patch_r : cy_i + patch_r + 1, cx_i - patch_r : cx_i + patch_r + 1]
    inner_mask, annulus_mask = _get_masks(patch_r, r_px)

    fg_ratio = float(np.mean(bin_patch[inner_mask] > 0))
    inner_mean = float(np.mean(norm_patch[inner_mask]))
    ann_vals = norm_patch[annulus_mask]
    annulus_ref = float(np.percentile(ann_vals, 75)) if ann_vals.size > 0 else 240.0

    rel_darkness = float(np.clip((annulus_ref - inner_mean) / max(annulus_ref, 50.0), 0.0, 1.0))
    return 0.50 * fg_ratio + 0.50 * rel_darkness


@dataclass
class GroupDecision:
    status: str  # "SELECTED" | "BLANK" | "MULTI_MARK" | "AMBIGUOUS"
    selected_index: Optional[int]
    selected_label: Optional[str]
    marked_labels: list[str]
    best_guess_label: Optional[str]
    confidence: float
    calibrated_scores: list[float]


def _classify_group(
    raw_scores: list[float],
    labels: tuple[str, ...] | list[str],
    baseline: float,
    flag_faint_marks: bool = False,
) -> GroupDecision:
    cal = [round(max(0.0, s - baseline), 4) for s in raw_scores]
    order = sorted(range(len(cal)), key=lambda i: cal[i], reverse=True)
    i1 = order[0]
    s1 = cal[i1]
    s2 = cal[order[1]] if len(order) > 1 else 0.0
    margin = s1 - s2

    clean_blank_max = 0.105 if flag_faint_marks else 0.16
    blank_max = 0.16
    mark_min = 0.24
    multi_second_min = 0.25
    margin_min = 0.12

    marked_labels = [labels[idx] for idx, sc in enumerate(cal) if sc >= 0.22]

    if s1 < clean_blank_max:
        conf = min(1.0, max(0.0, ((blank_max - s1) / blank_max) * 0.6 + 0.4))
        return GroupDecision(
            status="BLANK",
            selected_index=None,
            selected_label=None,
            marked_labels=[],
            best_guess_label=None,
            confidence=round(conf, 3),
            calibrated_scores=cal,
        )

    # Faint smudges or X cross-outs on an otherwise empty row (0.105 <= s1 < 0.16)
    if flag_faint_marks and s1 < blank_max:
        faint_labels = [labels[idx] for idx, sc in enumerate(cal) if sc >= 0.105]
        return GroupDecision(
            status="AMBIGUOUS",
            selected_index=None,
            selected_label=None,
            marked_labels=faint_labels,
            best_guess_label=None,
            confidence=round(max(0.1, 1.0 - (s1 / blank_max) * 0.55), 3),
            calibrated_scores=cal,
        )

    if s2 >= multi_second_min or (s2 >= 0.20 and margin < 0.07 and s1 >= 0.25):
        return GroupDecision(
            status="MULTI_MARK",
            selected_index=None,
            selected_label=None,
            marked_labels=marked_labels or [labels[i1], labels[order[1]]],
            best_guess_label=labels[i1],
            confidence=0.0,
            calibrated_scores=cal,
        )

    conf = min(1.0, max(0.0, ((s1 - 0.14) / 0.36) * 0.40 + (margin / 0.24) * 0.60))
    if s1 >= mark_min and margin >= margin_min and conf >= 0.72:
        return GroupDecision(
            status="SELECTED",
            selected_index=i1,
            selected_label=labels[i1],
            marked_labels=[labels[i1]],
            best_guess_label=labels[i1],
            confidence=round(conf, 3),
            calibrated_scores=cal,
        )

    return GroupDecision(
        status="AMBIGUOUS",
        selected_index=None,
        selected_label=None,
        marked_labels=marked_labels or [labels[i1]],
        best_guess_label=labels[i1],
        confidence=round(conf, 3),
        calibrated_scores=cal,
    )


def score_warped_sheet(
    warped_bgr: np.ndarray,
    spec: OmrTemplateSpec,
    include_preview: bool = True,
) -> dict:
    norm, binary = _prepare_illumination_layers(warped_bgr)
    col_offsets = _estimate_column_offsets(binary, spec)

    overlay = warped_bgr.copy() if include_preview else None

    # ── 1. Score MCQ Bubbles ──────────────────────────────────────────────────
    mcq_raw_rows: list[tuple[int, list[tuple[float, float, float, float]]]] = []
    all_mcq_raw: list[float] = []

    for q in spec.questions:
        dx, dy_top, dy_slope = col_offsets.get(q.column_index, (0.0, 0.0, 0.0))
        dy = dy_top + q.row_in_column * dy_slope
        row_items: list[tuple[float, float, float, float]] = []
        for b in q.bubbles:
            cx = mm_to_px_x(b.cx_mm) + dx
            cy = mm_to_px_y(b.cy_mm) + dy
            r = mm_to_px_len(b.radius_mm)
            s = _score_bubble(norm, binary, cx, cy, r)
            row_items.append((s, cx, cy, r))
            all_mcq_raw.append(s)
        mcq_raw_rows.append((q.question_number, row_items))

    mcq_baseline = float(np.clip(np.percentile(all_mcq_raw, 20) if all_mcq_raw else 0.0, 0.0, 0.24))

    answer_results: list[dict] = []
    ambiguous_count = 0
    multi_mark_count = 0
    confidences: list[float] = []

    for q_num, row_items in mcq_raw_rows:
        raw_scores = [x[0] for x in row_items]
        decision = _classify_group(raw_scores, OPTION_LABELS_BN, mcq_baseline, flag_faint_marks=True)
        confidences.append(decision.confidence)

        crop_b64: Optional[str] = None
        if decision.status in ("AMBIGUOUS", "MULTI_MARK"):
            if decision.status == "AMBIGUOUS":
                ambiguous_count += 1
            else:
                multi_mark_count += 1
            xs = [x[1] for x in row_items]
            ys = [x[2] for x in row_items]
            r = row_items[0][3]
            x0 = max(0, int(min(xs) - r - 95))
            x1 = min(CANONICAL_WIDTH_PX, int(max(xs) + r + 25))
            y0 = max(0, int(min(ys) - r - 18))
            y1 = min(CANONICAL_HEIGHT_PX, int(max(ys) + r + 18))
            crop_b64 = _encode_jpeg_b64(warped_bgr[y0:y1, x0:x1], quality=82)

        if overlay is not None:
            for idx, (_, cx, cy, r) in enumerate(row_items):
                center = (int(round(cx)), int(round(cy)))
                rad = int(round(r))
                if decision.status == "SELECTED" and decision.selected_index == idx:
                    cv2.circle(overlay, center, rad + 3, (34, 197, 94), 3)
                elif decision.status == "AMBIGUOUS" and (
                    decision.best_guess_label == OPTION_LABELS_BN[idx]
                    or decision.calibrated_scores[idx] >= 0.105
                ):
                    cv2.circle(overlay, center, rad + 4, (0, 165, 255), 3)
                elif decision.status == "MULTI_MARK" and decision.calibrated_scores[idx] >= 0.20:
                    cv2.circle(overlay, center, rad + 4, (0, 0, 235), 3)

        answer_results.append(
            {
                "questionNumber": q_num,
                "selectedOption": decision.selected_label,
                "markedOptions": decision.marked_labels,
                "bestGuess": decision.best_guess_label,
                "status": decision.status,
                "confidence": decision.confidence,
                "scores": decision.calibrated_scores,
                "cropBase64": crop_b64,
            }
        )

    # ── 2. Score Roll / ID Grid ───────────────────────────────────────────────
    roll_digits: list[dict] = []
    roll_string_chars: list[str] = []
    roll_needs_review = False
    roll_crop_b64: Optional[str] = None

    if spec.roll_enabled and spec.roll_columns:
        all_roll_raw: list[float] = []
        roll_col_items: list[tuple[int, list[tuple[float, float, float, float]]]] = []

        for r_col in spec.roll_columns:
            col_items: list[tuple[float, float, float, float]] = []
            for b in r_col.bubbles:
                cx = mm_to_px_x(b.cx_mm)
                cy = mm_to_px_y(b.cy_mm)
                r = mm_to_px_len(b.radius_mm)
                s = _score_bubble(norm, binary, cx, cy, r)
                col_items.append((s, cx, cy, r))
                all_roll_raw.append(s)
            roll_col_items.append((r_col.digit_index, col_items))

        roll_baseline = float(np.clip(np.percentile(all_roll_raw, 25) if all_roll_raw else 0.0, 0.0, 0.24))
        digit_labels = [str(d) for d in range(10)]

        for d_idx, col_items in roll_col_items:
            decision = _classify_group([x[0] for x in col_items], digit_labels, roll_baseline)
            if decision.status != "SELECTED":
                roll_needs_review = True
                roll_string_chars.append("?")
            else:
                roll_string_chars.append(decision.selected_label or "?")

            if overlay is not None and decision.selected_index is not None:
                _, cx, cy, r = col_items[decision.selected_index]
                cv2.circle(overlay, (int(round(cx)), int(round(cy))), int(round(r)) + 3, (34, 197, 94), 3)

            roll_digits.append(
                {
                    "digitIndex": d_idx,
                    "digit": decision.selected_label,
                    "bestGuess": decision.best_guess_label,
                    "status": decision.status,
                    "confidence": decision.confidence,
                }
            )

        if roll_needs_review:
            rx0 = max(0, int(mm_to_px_x(19.0)))
            ry0 = max(0, int(mm_to_px_y(47.0)))
            rx1 = min(CANONICAL_WIDTH_PX, int(mm_to_px_x(99.0)))
            ry1 = min(CANONICAL_HEIGHT_PX, int(mm_to_px_y(111.0)))
            roll_crop_b64 = _encode_jpeg_b64(warped_bgr[ry0:ry1, rx0:rx1], max_width=520, quality=80)

    # ── 3. Score Set Code ─────────────────────────────────────────────────────
    set_code_result: Optional[dict] = None
    if spec.set_code_enabled and spec.set_code_bubbles:
        set_items: list[tuple[float, float, float, float]] = []
        for b in spec.set_code_bubbles:
            cx = mm_to_px_x(b.cx_mm)
            cy = mm_to_px_y(b.cy_mm)
            r = mm_to_px_len(b.radius_mm)
            set_items.append((_score_bubble(norm, binary, cx, cy, r), cx, cy, r))
        set_baseline = float(np.clip(np.percentile([x[0] for x in set_items], 20), 0.0, 0.24))
        decision = _classify_group([x[0] for x in set_items], SET_LABELS_BN, set_baseline)
        if overlay is not None and decision.selected_index is not None:
            _, cx, cy, r = set_items[decision.selected_index]
            cv2.circle(overlay, (int(round(cx)), int(round(cy))), int(round(r)) + 3, (34, 197, 94), 3)
        set_code_result = {
            "selectedSet": decision.selected_label,
            "bestGuess": decision.best_guess_label,
            "status": decision.status,
            "confidence": decision.confidence,
        }

    preview_b64 = (
        _encode_jpeg_b64(
            overlay,
            max_width=settings.preview_width_px,
            quality=settings.preview_jpeg_quality,
        )
        if overlay is not None
        else None
    )

    avg_conf = round(sum(confidences) / len(confidences), 3) if confidences else 0.0

    return {
        "rollNumber": "".join(roll_string_chars) if roll_string_chars else None,
        "rollNeedsReview": roll_needs_review,
        "rollDigits": roll_digits,
        "rollCropBase64": roll_crop_b64,
        "setCode": set_code_result,
        "answers": answer_results,
        "ambiguousCount": ambiguous_count,
        "multiMarkCount": multi_mark_count,
        "averageConfidence": avg_conf,
        "warpedPreviewBase64": preview_b64,
    }
