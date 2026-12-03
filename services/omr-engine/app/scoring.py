from __future__ import annotations

import base64
import math
import threading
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
_MASK_CACHE: dict[tuple[int, float], tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]] = {}
_MASK_CACHE_LOCK = threading.Lock()


def _get_masks(
    patch_r: int, bubble_r_px: float
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    key = (patch_r, round(bubble_r_px, 1))
    with _MASK_CACHE_LOCK:
        cached = _MASK_CACHE.get(key)
    if cached is not None:
        return cached

    size = 2 * patch_r + 1
    yy, xx = np.ogrid[:size, :size]
    dist2 = (xx - patch_r) ** 2 + (yy - patch_r) ** 2

    core_r = max(2.5, 0.45 * bubble_r_px)
    ring_out_r = max(4.5, 0.72 * bubble_r_px)
    inner_r = max(4.0, 0.66 * bubble_r_px)
    ann_in = 1.22 * bubble_r_px
    ann_out = min(float(patch_r), 1.68 * bubble_r_px)

    core_mask = dist2 <= (core_r ** 2)
    ring_mask = (dist2 > (core_r ** 2)) & (dist2 <= (ring_out_r ** 2))
    inner_mask = dist2 <= (inner_r ** 2)
    annulus_mask = (dist2 >= (ann_in ** 2)) & (dist2 <= (ann_out ** 2))

    masks = (core_mask, ring_mask, inner_mask, annulus_mask)
    with _MASK_CACHE_LOCK:
        _MASK_CACHE[key] = masks
    return masks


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


_BG_CLOSE_KERNEL = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (33, 33))


def _prepare_illumination_layers(warped_bgr: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    gray = cv2.cvtColor(warped_bgr, cv2.COLOR_BGR2GRAY)
    min_ch = np.min(warped_bgr, axis=2)
    # Blend luminance with darkest channel so blue/violet ballpoint ink reads nearly as dark as black ink
    base = cv2.addWeighted(gray, 0.35, min_ch, 0.65, 0)

    # Estimate paper background via morphological closing at 2x downscale (~66px effective kernel > max bubble dia),
    # removing dense-bubble haloing while accurately tracking sharp shadow boundaries.
    h, w = base.shape[:2]
    small = cv2.resize(base, (max(1, w // 2), max(1, h // 2)), interpolation=cv2.INTER_AREA)
    bg_small = cv2.morphologyEx(small, cv2.MORPH_CLOSE, _BG_CLOSE_KERNEL)
    bg_small = cv2.GaussianBlur(bg_small, (7, 7), 0)
    bg = cv2.resize(bg_small, (w, h), interpolation=cv2.INTER_LINEAR)

    norm = np.clip(
        (base.astype(np.float32) / np.maximum(bg.astype(np.float32), 20.0)) * 245.0,
        0,
        255,
    ).astype(np.uint8)
    # Wide box-mean adaptive threshold avoids center hollowing inside uniformly shaded light-pencil bubbles
    binary = cv2.adaptiveThreshold(
        norm,
        255,
        cv2.ADAPTIVE_THRESH_MEAN_C,
        cv2.THRESH_BINARY_INV,
        161,
        18,
    )
    return norm, binary


_RING_TOPHAT_KERNEL = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))


def _prepare_edge_map(norm: np.ndarray) -> np.ndarray:
    """
    Extracts thin printed ink strokes (bubble outlines + timing ticks) via morphological
    top-hat on inverted illumination-normalized image so peaks sit directly over circle rims.
    """
    return cv2.morphologyEx(255 - norm, cv2.MORPH_TOPHAT, _RING_TOPHAT_KERNEL).astype(np.float32)


def _match_bubble_ring_stencil(
    edge_map: np.ndarray,
    bubbles: list[tuple[float, float, float]],
    search_x: int = 24,
    search_y: int = 24,
    min_corr: float = 0.24,
    min_gain: float = 0.04,
) -> Optional[tuple[float, float]]:
    """
    Matches a synthetic hollow-ring stencil of `bubbles` [(cx_px, cy_px, r_px), ...]
    against `edge_map` within ±(search_x, search_y) pixels.
    Aligns strictly to printed circle outlines (ignoring solid dark ink fills inside),
    and refuses noisy shifts unless peak correlation beats (0, 0) by `min_gain`.
    """
    if not bubbles:
        return None

    h, w = edge_map.shape[:2]
    pad = int(math.ceil(max(b[2] for b in bubbles))) + 5
    min_x = int(math.floor(min(b[0] for b in bubbles))) - pad
    min_y = int(math.floor(min(b[1] for b in bubbles))) - pad
    max_x = int(math.ceil(max(b[0] for b in bubbles))) + pad
    max_y = int(math.ceil(max(b[1] for b in bubbles))) + pad

    tw = max_x - min_x + 1
    th = max_y - min_y + 1
    if tw < 12 or th < 12:
        return None

    stencil = np.zeros((th, tw), dtype=np.float32)
    for cx, cy, r in bubbles:
        cv2.circle(
            stencil,
            (int(round(cx - min_x)), int(round(cy - min_y))),
            max(3, int(round(r))),
            1.0,
            2,
            cv2.LINE_AA,
        )
    stencil = cv2.GaussianBlur(stencil, (3, 3), 0)

    sx = max(1, search_x)
    sy = max(1, search_y)
    rx0 = max(0, min_x - sx)
    ry0 = max(0, min_y - sy)
    rx1 = min(w, max_x + sx + 1)
    ry1 = min(h, max_y + sy + 1)

    if rx1 - rx0 < tw or ry1 - ry0 < th:
        return None

    roi = edge_map[ry0:ry1, rx0:rx1]
    res = cv2.matchTemplate(roi, stencil, cv2.TM_CCOEFF_NORMED)
    _, max_val, _, max_loc = cv2.minMaxLoc(res)
    if float(max_val) < min_corr:
        return None

    zero_x = min_x - rx0
    zero_y = min_y - ry0
    zero_corr = (
        float(res[zero_y, zero_x])
        if 0 <= zero_y < res.shape[0] and 0 <= zero_x < res.shape[1]
        else 0.0
    )
    if min_gain > 0.0 and (float(max_val) - zero_corr) < min_gain:
        return (0.0, 0.0)

    px, py = max_loc
    # Quadratic sub-pixel refinement on correlation peak
    sub_x = float(px)
    sub_y = float(py)
    if 0 < px < res.shape[1] - 1:
        denom_x = float(res[py, px - 1] - 2.0 * res[py, px] + res[py, px + 1])
        if denom_x < -1e-6:
            sub_x += max(-0.5, min(0.5, 0.5 * float(res[py, px - 1] - res[py, px + 1]) / denom_x))
    if 0 < py < res.shape[0] - 1:
        denom_y = float(res[py - 1, px] - 2.0 * res[py, px] + res[py + 1, px])
        if denom_y < -1e-6:
            sub_y += max(-0.5, min(0.5, 0.5 * float(res[py - 1, px] - res[py + 1, px]) / denom_y))

    dx = float((rx0 + sub_x) - min_x)
    dy = float((ry0 + sub_y) - min_y)
    return (dx, dy)


def _find_timing_offset(
    binary: np.ndarray,
    expected_cx: float,
    expected_cy: float,
    expected_bw: float = 22.0,
    expected_bh: float = 12.0,
    search_x: int = 26,
    search_y: int = 26,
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
    best_score = 1e9
    best_offset: Optional[tuple[float, float]] = None
    local_cx = expected_cx - x0
    local_cy = expected_cy - y0

    for lbl in range(1, num_labels):
        area = int(stats[lbl, cv2.CC_STAT_AREA])
        bw = int(stats[lbl, cv2.CC_STAT_WIDTH])
        bh = int(stats[lbl, cv2.CC_STAT_HEIGHT])
        if area < 45 or area > 2200 or bw < 10 or bh < 5:
            continue
        fill_ratio = area / float(max(1, bw * bh))
        if fill_ratio < 0.50:
            continue
        if bw < expected_bw * 0.45 or bw > expected_bw * 1.85:
            continue
        if bh < expected_bh * 0.45 or bh > expected_bh * 2.15:
            continue
        if bw < bh * 1.15:
            continue

        cx_c, cy_c = centroids[lbl]
        dx = float(cx_c - local_cx)
        dy = float(cy_c - local_cy)
        if abs(dx) > 25.0 or abs(dy) > 25.0:
            continue
        dist2 = dx * dx + dy * dy
        shape_pen = 0.5 * ((bw - expected_bw) ** 2 + (bh - expected_bh) ** 2)
        score = dist2 + shape_pen
        if score < best_score:
            best_score = score
            best_offset = (dx, dy)

    return best_offset


def _estimate_column_offsets(
    binary: np.ndarray,
    edge_map: np.ndarray,
    spec: OmrTemplateSpec,
) -> dict[int, tuple[list[float], list[float], list[float]]]:
    """
    Returns per-column 2D micro-alignment knots:
        col_idx -> (knot_rows, knot_dxs, knot_dys)
    for piecewise-linear interpolation across curved/bowed paper rows.
    """
    rows_by_col: dict[int, list] = {}
    for q in spec.questions:
        rows_by_col.setdefault(q.column_index, []).append(q)
    for col_qs in rows_by_col.values():
        col_qs.sort(key=lambda item: item.row_in_column)

    result: dict[int, tuple[list[float], list[float], list[float]]] = {}
    for tm in spec.timing_marks:
        bar = tm.top_bar
        bar_cx = mm_to_px_x(bar.x_mm + bar.width_mm * 0.5)
        bar_cy = mm_to_px_y(bar.y_mm + bar.height_mm * 0.5)
        bar_w = mm_to_px_len(bar.width_mm)
        bar_h = mm_to_px_len(bar.height_mm)
        top_off = _find_timing_offset(
            binary, bar_cx, bar_cy, expected_bw=bar_w, expected_bh=bar_h, search_x=28, search_y=28
        )

        anchors: list[tuple[float, float, float]] = []
        if top_off is not None:
            anchors.append((-0.8, top_off[0], top_off[1]))

        col_q_map = {q.row_in_column: q for q in rows_by_col.get(tm.column_index, [])}
        for tick_spec in tm.row_ticks:
            tick = tick_spec.rect
            tcx = mm_to_px_x(tick.x_mm + tick.width_mm * 0.5)
            tcy = mm_to_px_y(tick.y_mm + tick.height_mm * 0.5)
            tick_w = mm_to_px_len(tick.width_mm)
            tick_h = mm_to_px_len(tick.height_mm)
            off = _find_timing_offset(
                binary, tcx, tcy, expected_bw=tick_w, expected_bh=tick_h, search_x=26, search_y=26
            )
            if off is None and tick_spec.row_in_column in col_q_map:
                q = col_q_map[tick_spec.row_in_column]
                q_bubbles = [
                    (mm_to_px_x(b.cx_mm), mm_to_px_y(b.cy_mm), mm_to_px_len(b.radius_mm))
                    for b in q.bubbles
                ]
                off = _match_bubble_ring_stencil(edge_map, q_bubbles, search_x=26, search_y=26)

            if off is not None:
                anchors.append((float(tick_spec.row_in_column), off[0], off[1]))

        # Also anchor bottom-most row via ring stencil if >3 rows after the last timing tick
        col_qs = rows_by_col.get(tm.column_index, [])
        if col_qs:
            last_q = col_qs[-1]
            if not anchors or (last_q.row_in_column - anchors[-1][0]) >= 2.0:
                last_bubbles = [
                    (mm_to_px_x(b.cx_mm), mm_to_px_y(b.cy_mm), mm_to_px_len(b.radius_mm))
                    for b in last_q.bubbles
                ]
                last_off = _match_bubble_ring_stencil(edge_map, last_bubbles, search_x=26, search_y=26)
                if last_off is not None:
                    anchors.append((float(last_q.row_in_column), last_off[0], last_off[1]))

        if not anchors:
            result[tm.column_index] = ([0.0], [0.0], [0.0])
            continue

        # Median-deviation guard against isolated bad ticks when >= 3 anchors exist
        if len(anchors) >= 3:
            med_dx = float(np.median([a[1] for a in anchors]))
            med_dy = float(np.median([a[2] for a in anchors]))
            filtered = [a for a in anchors if abs(a[1] - med_dx) <= 18.0 and abs(a[2] - med_dy) <= 18.0]
            if filtered:
                anchors = filtered

        anchors.sort(key=lambda a: a[0])
        knot_rows = [a[0] for a in anchors]
        knot_dxs = [max(-26.0, min(26.0, a[1])) for a in anchors]
        knot_dys = [max(-26.0, min(26.0, a[2])) for a in anchors]
        result[tm.column_index] = (knot_rows, knot_dxs, knot_dys)

    return result


def _estimate_roll_quadrant_offsets(
    edge_map: np.ndarray,
    roll_columns: list,
) -> dict[tuple[int, int], tuple[float, float]]:
    """
    Estimates smooth local (dx, dy) across the Roll Grid by aligning 4 hollow-ring quadrant
    stencils (3 cols x 5 rows each) and bilinearly interpolating per (digit_index, row).
    """
    all_pts = [
        (mm_to_px_x(b.cx_mm), mm_to_px_y(b.cy_mm), mm_to_px_len(b.radius_mm), r_col.digit_index, b.value_index)
        for r_col in roll_columns
        for b in r_col.bubbles
    ]
    if not all_pts:
        return {}

    quads = [
        ("TL", [p for p in all_pts if p[3] <= 2 and p[4] <= 4]),
        ("TR", [p for p in all_pts if p[3] >= 3 and p[4] <= 4]),
        ("BL", [p for p in all_pts if p[3] <= 2 and p[4] >= 5]),
        ("BR", [p for p in all_pts if p[3] >= 3 and p[4] >= 5]),
    ]
    quad_results: list[tuple[float, float, float, float]] = []
    for _, q_pts in quads:
        if not q_pts:
            continue
        off = _match_bubble_ring_stencil(
            edge_map,
            [(p[0], p[1], p[2]) for p in q_pts],
            search_x=22,
            search_y=21,
            min_corr=0.28,
            min_gain=0.03,
        )
        if off is not None:
            cx_m = float(np.mean([p[0] for p in q_pts]))
            cy_m = float(np.mean([p[1] for p in q_pts]))
            quad_results.append((cx_m, cy_m, max(-26.0, min(26.0, off[0])), max(-26.0, min(26.0, off[1]))))

    if not quad_results:
        return {}

    offsets: dict[tuple[int, int], tuple[float, float]] = {}
    for _, _, _, d_idx, val_idx in all_pts:
        # Retrieve bubble center for inverse-distance weighting across matched quadrants
        bx = mm_to_px_x(roll_columns[d_idx].bubbles[val_idx].cx_mm)
        by = mm_to_px_y(roll_columns[d_idx].bubbles[val_idx].cy_mm)
        w_sum = 0.0
        dx_sum = 0.0
        dy_sum = 0.0
        for qx, qy, qdx, qdy in quad_results:
            dist2 = (bx - qx) ** 2 + (by - qy) ** 2
            weight = 1.0 / (dist2 + 2500.0)
            w_sum += weight
            dx_sum += weight * qdx
            dy_sum += weight * qdy
        offsets[(d_idx, val_idx)] = (dx_sum / w_sum, dy_sum / w_sum)

    return offsets


@dataclass(frozen=True)
class BubbleSample:
    score: float
    rel_darkness: float
    inner_mean: float
    cx: float
    cy: float
    r: float


def compute_warped_sheet_sharpness(warped_bgr: np.ndarray) -> float:
    """
    Computes Laplacian variance inside the canonical OMR sheet frame (excluding outside desk background)
    normalized to ~820px width so blurry photos on sharp desks are flagged reliably.
    """
    h, w = warped_bgr.shape[:2]
    y0, y1 = min(h, 150), max(min(h, 150) + 1, min(h, 2550))
    x0, x1 = min(w, 120), max(min(w, 120) + 1, min(w, 1760))
    roi = warped_bgr[y0:y1, x0:x1]
    if roi.size == 0:
        return 0.0
    target_w = 820
    scale = target_w / float(roi.shape[1])
    small = cv2.resize(roi, (target_w, max(1, int(roi.shape[0] * scale))), interpolation=cv2.INTER_AREA)
    gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
    return round(float(cv2.Laplacian(gray, cv2.CV_64F).var()), 2)


def _score_bubble_features(
    norm: np.ndarray,
    binary: np.ndarray,
    cx_px: float,
    cy_px: float,
    r_px: float,
) -> BubbleSample:
    h, w = norm.shape[:2]
    patch_r = max(10, int(math.ceil(1.70 * r_px)))
    cx_i = int(round(cx_px))
    cy_i = int(round(cy_px))

    if cx_i - patch_r < 0 or cy_i - patch_r < 0 or cx_i + patch_r >= w or cy_i + patch_r >= h:
        return BubbleSample(score=0.0, rel_darkness=0.0, inner_mean=245.0, cx=cx_px, cy=cy_px, r=r_px)

    norm_patch = norm[cy_i - patch_r : cy_i + patch_r + 1, cx_i - patch_r : cx_i + patch_r + 1]
    bin_patch = binary[cy_i - patch_r : cy_i + patch_r + 1, cx_i - patch_r : cx_i + patch_r + 1]
    core_mask, ring_mask, inner_mask, annulus_mask = _get_masks(patch_r, r_px)

    core_fg = float(np.mean(bin_patch[core_mask] > 0)) if np.any(core_mask) else 0.0
    ring_fg = float(np.mean(bin_patch[ring_mask] > 0)) if np.any(ring_mask) else core_fg
    fg_combined = 0.55 * core_fg + 0.45 * ring_fg

    inner_mean = float(np.mean(norm_patch[inner_mask]))
    ann_vals = norm_patch[annulus_mask]
    annulus_ref = float(np.percentile(ann_vals, 75)) if ann_vals.size > 0 else 240.0

    rel_darkness = float(np.clip((annulus_ref - inner_mean) / max(annulus_ref, 50.0), 0.0, 1.0))
    score = 0.38 * fg_combined + 0.62 * rel_darkness
    return BubbleSample(
        score=score,
        rel_darkness=rel_darkness,
        inner_mean=inner_mean,
        cx=cx_px,
        cy=cy_px,
        r=r_px,
    )


def _score_bubble(
    norm: np.ndarray,
    binary: np.ndarray,
    cx_px: float,
    cy_px: float,
    r_px: float,
) -> float:
    return _score_bubble_features(norm, binary, cx_px, cy_px, r_px).score


@dataclass
class GroupDecision:
    status: str  # "SELECTED" | "BLANK" | "MULTI_MARK" | "AMBIGUOUS"
    selected_index: Optional[int]
    selected_label: Optional[str]
    marked_labels: list[str]
    best_guess_label: Optional[str]
    confidence: float
    calibrated_scores: list[float]


def _estimate_bimodal_thresholds(
    mcq_raw_rows: list[tuple[int, list[BubbleSample]]],
    opt_baselines: list[float],
) -> tuple[float, float, float, float]:
    """
    Adapts classification thresholds using the sheet's own blank-vs-filled distribution
    while keeping conservative bounds when the sheet is mostly empty.
    Returns (clean_blank_max, blank_max, mark_min, multi_second_min).
    """
    clean_blank_max = 0.105
    blank_max = 0.16
    mark_min = 0.24
    multi_second_min = 0.25

    if len(mcq_raw_rows) < 6:
        return clean_blank_max, blank_max, mark_min, multi_second_min

    row_top1: list[float] = []
    non_top: list[float] = []
    for _, items in mcq_raw_rows:
        cals = [max(0.0, items[i].score - opt_baselines[i]) for i in range(len(items))]
        s_sorted = sorted(cals, reverse=True)
        if s_sorted:
            row_top1.append(s_sorted[0])
            non_top.extend(s_sorted[1:])

    active_tops = [x for x in row_top1 if x >= 0.18]
    if len(active_tops) < max(4, len(row_top1) // 4):
        return clean_blank_max, blank_max, mark_min, multi_second_min

    blank_med = float(np.median(non_top)) if non_top else 0.02
    filled_low = float(np.percentile(active_tops, 15))

    if 0.21 <= filled_low < 0.36:
        mark_min = max(0.20, min(0.24, filled_low * 0.72))
        clean_blank_max = max(0.095, min(0.115, blank_med + 0.07))
    elif filled_low >= 0.55:
        clean_blank_max = max(0.105, min(0.125, blank_med + 0.085))
        multi_second_min = 0.26

    return clean_blank_max, blank_max, mark_min, multi_second_min


def _classify_group(
    raw_scores: list[float],
    labels: tuple[str, ...] | list[str],
    baseline: float | list[float],
    flag_faint_marks: bool = False,
    samples: Optional[list[BubbleSample]] = None,
    thresholds: Optional[tuple[float, float, float, float]] = None,
) -> GroupDecision:
    if isinstance(baseline, (list, tuple)):
        cal = [round(max(0.0, s - baseline[idx]), 4) for idx, s in enumerate(raw_scores)]
    else:
        cal = [round(max(0.0, s - baseline), 4) for s in raw_scores]
    order = sorted(range(len(cal)), key=lambda i: cal[i], reverse=True)
    i1 = order[0]
    i2 = order[1] if len(order) > 1 else i1
    s1 = cal[i1]
    s2 = cal[i2] if len(order) > 1 else 0.0
    margin = s1 - s2

    if thresholds is not None:
        t_clean, t_blank, t_mark, t_multi = thresholds
        clean_blank_max = t_clean if flag_faint_marks else t_blank
        blank_max = t_blank
        mark_min = t_mark
        multi_second_min = t_multi
    else:
        clean_blank_max = 0.105 if flag_faint_marks else 0.16
        blank_max = 0.16
        mark_min = 0.24
        multi_second_min = 0.25
    margin_min = 0.12

    # Suppress light incomplete-eraser smudges when the primary mark is decisively dark ink
    if samples is not None and len(samples) > max(i1, i2) and i1 != i2:
        prim = samples[i1]
        sec = samples[i2]
        if (
            s1 >= 0.52
            and margin >= 0.22
            and prim.rel_darkness >= 0.62
            and sec.rel_darkness <= 0.50 * prim.rel_darkness
            and sec.inner_mean >= 122.0
        ):
            s2 = 0.0
            margin = s1

    marked_labels = [
        labels[idx]
        for idx, sc in enumerate(cal)
        if sc >= 0.22 and (idx == i1 or idx != i2 or s2 > 0.0)
    ]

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

    # Faint smudges or X cross-outs on an otherwise empty row (clean_blank_max <= s1 < blank_max)
    if flag_faint_marks and s1 < blank_max:
        faint_labels = [labels[idx] for idx, sc in enumerate(cal) if sc >= clean_blank_max]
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
            marked_labels=marked_labels or [labels[i1], labels[i2]],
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
    sheet_blur_var = compute_warped_sheet_sharpness(warped_bgr)
    norm, binary = _prepare_illumination_layers(warped_bgr)
    edge_map = _prepare_edge_map(norm)
    col_offsets = _estimate_column_offsets(binary, edge_map, spec)

    overlay = warped_bgr.copy() if include_preview else None

    # ── 1. Score MCQ Bubbles ──────────────────────────────────────────────────
    mcq_raw_rows: list[tuple[int, list[BubbleSample]]] = []
    all_mcq_raw: list[float] = []
    opt_raw_buckets: list[list[float]] = [[], [], [], []]

    for q in spec.questions:
        knots = col_offsets.get(q.column_index)
        if knots is not None:
            k_rows, k_dxs, k_dys = knots
            dx_est = float(np.interp(float(q.row_in_column), k_rows, k_dxs))
            dy_est = float(np.interp(float(q.row_in_column), k_rows, k_dys))
        else:
            dx_est, dy_est = 0.0, 0.0

        # Fine per-row ring-stencil refinement within ±6 px around interpolated curve
        base_bubbles = [
            (
                mm_to_px_x(b.cx_mm) + dx_est,
                mm_to_px_y(b.cy_mm) + dy_est,
                mm_to_px_len(b.radius_mm),
            )
            for b in q.bubbles
        ]
        fine_off = _match_bubble_ring_stencil(
            edge_map, base_bubbles, search_x=6, search_y=6, min_corr=0.20, min_gain=0.03
        )
        dx = dx_est + (fine_off[0] if fine_off is not None else 0.0)
        dy = dy_est + (fine_off[1] if fine_off is not None else 0.0)

        row_items: list[BubbleSample] = []
        for idx_opt, b in enumerate(q.bubbles):
            cx = mm_to_px_x(b.cx_mm) + dx
            cy = mm_to_px_y(b.cy_mm) + dy
            r = mm_to_px_len(b.radius_mm)
            feat = _score_bubble_features(norm, binary, cx, cy, r)
            row_items.append(feat)
            all_mcq_raw.append(feat.score)
            if idx_opt < 4:
                opt_raw_buckets[idx_opt].append(feat.score)
        mcq_raw_rows.append((q.question_number, row_items))

    global_mcq_base = float(np.clip(np.percentile(all_mcq_raw, 20) if all_mcq_raw else 0.0, 0.0, 0.24))
    if len(mcq_raw_rows) >= 8:
        opt_baselines = [
            float(
                np.clip(
                    0.65 * (np.percentile(bkt, 20) if bkt else global_mcq_base) + 0.35 * global_mcq_base,
                    0.0,
                    0.24,
                )
            )
            for bkt in opt_raw_buckets
        ]
    else:
        opt_baselines = [global_mcq_base] * 4

    mcq_thresholds = _estimate_bimodal_thresholds(mcq_raw_rows, opt_baselines)

    answer_results: list[dict] = []
    ambiguous_count = 0
    multi_mark_count = 0
    confidences: list[float] = []

    for q_num, row_items in mcq_raw_rows:
        raw_scores = [x.score for x in row_items]
        decision = _classify_group(
            raw_scores,
            OPTION_LABELS_BN,
            opt_baselines,
            flag_faint_marks=True,
            samples=row_items,
            thresholds=mcq_thresholds,
        )
        confidences.append(decision.confidence)

        crop_b64: Optional[str] = None
        if decision.status in ("AMBIGUOUS", "MULTI_MARK"):
            if decision.status == "AMBIGUOUS":
                ambiguous_count += 1
            else:
                multi_mark_count += 1
            xs = [x.cx for x in row_items]
            ys = [x.cy for x in row_items]
            r = row_items[0].r
            x0 = max(0, int(min(xs) - r - 95))
            x1 = min(CANONICAL_WIDTH_PX, int(max(xs) + r + 25))
            y0 = max(0, int(min(ys) - r - 18))
            y1 = min(CANONICAL_HEIGHT_PX, int(max(ys) + r + 18))
            crop_b64 = _encode_jpeg_b64(warped_bgr[y0:y1, x0:x1], quality=82)

        if overlay is not None:
            for idx, feat in enumerate(row_items):
                center = (int(round(feat.cx)), int(round(feat.cy)))
                rad = int(round(feat.r))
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
        roll_row_buckets: list[list[float]] = [[] for _ in range(10)]
        roll_col_items: list[tuple[int, list[BubbleSample]]] = []
        roll_offsets = _estimate_roll_quadrant_offsets(edge_map, spec.roll_columns)

        for r_col in spec.roll_columns:
            col_items: list[BubbleSample] = []
            for b in r_col.bubbles:
                r_dx, r_dy = roll_offsets.get((r_col.digit_index, b.value_index), (0.0, 0.0))
                cx = mm_to_px_x(b.cx_mm) + r_dx
                cy = mm_to_px_y(b.cy_mm) + r_dy
                r = mm_to_px_len(b.radius_mm)
                feat = _score_bubble_features(norm, binary, cx, cy, r)
                col_items.append(feat)
                all_roll_raw.append(feat.score)
                if 0 <= b.value_index < 10:
                    roll_row_buckets[b.value_index].append(feat.score)
            roll_col_items.append((r_col.digit_index, col_items))

        global_roll_base = float(np.clip(np.percentile(all_roll_raw, 25) if all_roll_raw else 0.0, 0.0, 0.25))
        if len(roll_col_items) >= 4:
            roll_row_baselines = [
                float(
                    np.clip(
                        0.35 * (np.percentile(bkt, 25) if bkt else global_roll_base) + 0.65 * global_roll_base,
                        0.0,
                        0.26,
                    )
                )
                for bkt in roll_row_buckets
            ]
        else:
            roll_row_baselines = [global_roll_base] * 10
        digit_labels = [str(d) for d in range(10)]

        for d_idx, col_items in roll_col_items:
            decision = _classify_group(
                [x.score for x in col_items],
                digit_labels,
                roll_row_baselines,
                samples=col_items,
            )
            if decision.status != "SELECTED":
                roll_needs_review = True
                roll_string_chars.append("?")
            else:
                roll_string_chars.append(decision.selected_label or "?")

            if overlay is not None and decision.selected_index is not None:
                feat = col_items[decision.selected_index]
                cv2.circle(overlay, (int(round(feat.cx)), int(round(feat.cy))), int(round(feat.r)) + 3, (34, 197, 94), 3)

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
        set_bubbles_px = [
            (mm_to_px_x(b.cx_mm), mm_to_px_y(b.cy_mm), mm_to_px_len(b.radius_mm))
            for b in spec.set_code_bubbles
        ]
        set_off = _match_bubble_ring_stencil(edge_map, set_bubbles_px, search_x=24, search_y=24)
        s_dx, s_dy = set_off if set_off is not None else (0.0, 0.0)
        set_items: list[BubbleSample] = []
        for b in spec.set_code_bubbles:
            cx = mm_to_px_x(b.cx_mm) + s_dx
            cy = mm_to_px_y(b.cy_mm) + s_dy
            r = mm_to_px_len(b.radius_mm)
            set_items.append(_score_bubble_features(norm, binary, cx, cy, r))
        set_baseline = float(np.clip(np.percentile([x.score for x in set_items], 20), 0.0, 0.24))
        decision = _classify_group(
            [x.score for x in set_items],
            SET_LABELS_BN,
            set_baseline,
            samples=set_items,
        )
        if overlay is not None and decision.selected_index is not None:
            feat = set_items[decision.selected_index]
            cv2.circle(overlay, (int(round(feat.cx)), int(round(feat.cy))), int(round(feat.r)) + 3, (34, 197, 94), 3)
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
        "sheetBlurVariance": sheet_blur_var,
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
