"""
Synthetic OMR sheet generator + realistic camera/CamScanner degradation simulator.
Used by `benchmark.py` and `test_pipeline.py` to verify >= 99% engine accuracy.
"""

from __future__ import annotations

import json
import random
from typing import Literal, Optional

import cv2
import numpy as np
import qrcode

from app.templates import (
    OPTION_LABELS_BN,
    SET_LABELS_BN,
    OmrTemplateSpec,
    build_omr_template_spec,
)

# 300 DPI A4 canvas (~2480 x 3508 px)
DPI_SCALE = 300.0 / 25.4
PAGE_W = int(round(210.0 * DPI_SCALE))
PAGE_H = int(round(297.0 * DPI_SCALE))


def _mm(val: float) -> int:
    return int(round(val * DPI_SCALE))


def render_synthetic_sheet(
    mcq_count: int = 40,
    columns: Literal[2, 3, 4] = 4,
    include_roll: bool = True,
    include_set_code: bool = False,
    seed: int = 42,
    fill_style: Literal["solid_pen", "light_pencil", "offcenter_pen"] = "solid_pen",
    inject_double_marks: int = 1,
    inject_blanks: int = 2,
) -> tuple[np.ndarray, dict]:
    rng = random.Random(seed)
    img = np.full((PAGE_H, PAGE_W, 3), 255, dtype=np.uint8)

    spec: OmrTemplateSpec = build_omr_template_spec(
        mcq_count=mcq_count,
        columns=columns,
        include_roll_number=include_roll,
        include_set_code=include_set_code,
    )

    # 1. Draw ArUco markers (DICT_4X4_50 IDs 0..3)
    aruco_dict = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_4X4_50)
    for f in spec.fiducials:
        size_px = _mm(f.size_mm)
        marker_gray = cv2.aruco.generateImageMarker(aruco_dict, f.id, size_px)
        marker_bgr = cv2.cvtColor(marker_gray, cv2.COLOR_GRAY2BGR)
        x0, y0 = _mm(f.x_mm), _mm(f.y_mm)
        img[y0 : y0 + size_px, x0 : x0 + size_px] = marker_bgr

    # 2. Draw QR code (compact pipe payload)
    qr_payload = f"2|paper_{seed}|{spec.mcq_count}|{spec.columns}|{6 if include_roll else 0}|{1 if include_set_code else 0}"
    qr = qrcode.QRCode(border=0, error_correction=qrcode.constants.ERROR_CORRECT_M)
    qr.add_data(qr_payload)
    qr.make(fit=True)
    qr_pil = qr.make_image(fill_color="black", back_color="white").convert("RGB")
    qr_arr = cv2.cvtColor(np.array(qr_pil), cv2.COLOR_RGB2BGR)
    qr_size = _mm(spec.qr_box.width_mm * 0.88)
    qr_resized = cv2.resize(qr_arr, (qr_size, qr_size), interpolation=cv2.INTER_NEAREST)
    qx0 = _mm(spec.qr_box.x_mm + spec.qr_box.width_mm * 0.06)
    qy0 = _mm(spec.qr_box.y_mm + spec.qr_box.height_mm * 0.06)
    img[qy0 : qy0 + qr_size, qx0 : qx0 + qr_size] = qr_resized
    cv2.rectangle(
        img,
        (_mm(spec.qr_box.x_mm), _mm(spec.qr_box.y_mm)),
        (_mm(spec.qr_box.x_mm + spec.qr_box.width_mm), _mm(spec.qr_box.y_mm + spec.qr_box.height_mm)),
        (0, 0, 0),
        3,
    )

    def _draw_bubble_and_maybe_fill(cx_mm: float, cy_mm: float, r_mm: float, filled: bool, glyph: str):
        cx, cy, r = _mm(cx_mm), _mm(cy_mm), _mm(r_mm)
        cv2.circle(img, (cx, cy), r, (0, 0, 0), 4)
        # Simulate pure-black printed letter inside circle for clear printing across devices
        cv2.putText(
            img,
            glyph,
            (cx - int(r * 0.35), cy + int(r * 0.35)),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.58,
            (0, 0, 0),
            2,
            cv2.LINE_AA,
        )
        if filled:
            if fill_style == "solid_pen":
                cv2.circle(img, (cx, cy), int(r * 0.86), (18, 18, 22), -1)
            elif fill_style == "offcenter_pen":
                dx = rng.randint(-max(1, int(r * 0.14)), max(1, int(r * 0.14)))
                dy = rng.randint(-max(1, int(r * 0.14)), max(1, int(r * 0.14)))
                cv2.circle(img, (cx + dx, cy + dy), int(r * 0.80), (28, 28, 35), -1)
            else:  # light_pencil
                cv2.circle(img, (cx, cy), int(r * 0.84), (95, 95, 95), -1)

    # 3. Ground-truth Roll
    expected_roll: Optional[str] = None
    if include_roll:
        digits = [rng.randint(0, 9) for _ in range(6)]
        expected_roll = "".join(str(d) for d in digits)
        for col_idx, col in enumerate(spec.roll_columns):
            target_d = digits[col_idx]
            for b in col.bubbles:
                _draw_bubble_and_maybe_fill(b.cx_mm, b.cy_mm, b.radius_mm, b.value_index == target_d, str(b.value_index))

    # 4. Ground-truth Set Code
    expected_set: Optional[str] = None
    if include_set_code:
        set_idx = rng.randint(0, 3)
        expected_set = SET_LABELS_BN[set_idx]
        for b in spec.set_code_bubbles:
            _draw_bubble_and_maybe_fill(
                b.cx_mm, b.cy_mm, b.radius_mm, b.value_index == set_idx, ("A", "B", "C", "D")[b.value_index]
            )

    # 5. Timing marks
    for tm in spec.timing_marks:
        tb = tm.top_bar
        cv2.rectangle(
            img,
            (_mm(tb.x_mm), _mm(tb.y_mm)),
            (_mm(tb.x_mm + tb.width_mm), _mm(tb.y_mm + tb.height_mm)),
            (0, 0, 0),
            -1,
        )
        for tick_spec in tm.row_ticks:
            tick = tick_spec.rect
            cv2.rectangle(
                img,
                (_mm(tick.x_mm), _mm(tick.y_mm)),
                (_mm(tick.x_mm + tick.width_mm), _mm(tick.y_mm + tick.height_mm)),
                (0, 0, 0),
                -1,
            )

    # 6. Ground-truth MCQs
    q_indices = list(range(len(spec.questions)))
    rng.shuffle(q_indices)
    multi_set = set(q_indices[: min(inject_double_marks, len(spec.questions))])
    blank_set = set(q_indices[len(multi_set) : len(multi_set) + min(inject_blanks, len(spec.questions) - len(multi_set))])

    expected_answers: dict[int, dict] = {}
    for idx, q in enumerate(spec.questions):
        if idx in multi_set:
            chosen = sorted(rng.sample([0, 1, 2, 3], 2))
            expected_answers[q.question_number] = {"status": "MULTI_MARK", "selected": None}
        elif idx in blank_set:
            chosen = []
            expected_answers[q.question_number] = {"status": "BLANK", "selected": None}
        else:
            pick = rng.randint(0, 3)
            chosen = [pick]
            expected_answers[q.question_number] = {
                "status": "SELECTED",
                "selected": OPTION_LABELS_BN[pick],
            }

        for b in q.bubbles:
            _draw_bubble_and_maybe_fill(
                b.cx_mm, b.cy_mm, b.radius_mm, b.value_index in chosen, ("A", "B", "C", "D")[b.value_index]
            )

    truth = {
        "roll": expected_roll,
        "set_code": expected_set,
        "answers": expected_answers,
        "mcq_count": spec.mcq_count,
        "columns": spec.columns,
    }
    return img, truth


def apply_degradation(
    img_bgr: np.ndarray,
    mode: Literal[
        "clean",
        "skew_shadow",
        "rotate_180",
        "rotate_90",
        "camscanner_bw",
        "camscanner_magic",
        "camscanner_watermark",
    ],
    seed: int = 0,
) -> np.ndarray:
    rng = random.Random(seed)
    out = img_bgr.copy()

    if mode == "clean":
        return cv2.resize(out, (1654, 2339), interpolation=cv2.INTER_AREA)

    if mode == "rotate_180":
        out = cv2.rotate(out, cv2.ROTATE_180)
        return cv2.resize(out, (1654, 2339), interpolation=cv2.INTER_AREA)

    if mode == "rotate_90":
        out = cv2.rotate(out, cv2.ROTATE_90_CLOCKWISE)
        return cv2.resize(out, (2339, 1654), interpolation=cv2.INTER_AREA)

    if mode == "skew_shadow":
        h, w = out.shape[:2]
        # Downscale first to ~1800px phone photo resolution
        base = cv2.resize(out, (1500, 2120), interpolation=cv2.INTER_AREA)
        bh, bw = base.shape[:2]
        canvas = np.full((bh + 240, bw + 240, 3), (185, 178, 168), dtype=np.uint8)
        src = np.array([[0, 0], [bw, 0], [bw, bh], [0, bh]], dtype=np.float32)
        dst = np.array(
            [
                [120 + rng.randint(-45, 45), 110 + rng.randint(-45, 45)],
                [bw + 120 + rng.randint(-55, 45), 130 + rng.randint(-35, 55)],
                [bw + 110 + rng.randint(-45, 55), bh + 120 + rng.randint(-45, 45)],
                [100 + rng.randint(-45, 55), bh + 115 + rng.randint(-45, 45)],
            ],
            dtype=np.float32,
        )
        H = cv2.getPerspectiveTransform(src, dst)
        warped = cv2.warpPerspective(base, H, (canvas.shape[1], canvas.shape[0]), borderValue=(180, 172, 162))
        # Add diagonal shadow gradient + mild blur
        yy, xx = np.mgrid[0 : warped.shape[0], 0 : warped.shape[1]]
        grad = 0.62 + 0.38 * ((xx / float(warped.shape[1])) * 0.6 + (yy / float(warped.shape[0])) * 0.4)
        shadowed = np.clip(warped.astype(np.float32) * grad[..., None], 0, 255).astype(np.uint8)
        return cv2.GaussianBlur(shadowed, (3, 3), 0)

    if mode == "camscanner_magic":
        small = cv2.resize(out, (1654, 2339), interpolation=cv2.INTER_AREA)
        # Boost contrast and saturation like CamScanner Magic Color
        lab = cv2.cvtColor(small, cv2.COLOR_BGR2LAB)
        l, a, b = cv2.split(lab)
        l = cv2.createCLAHE(clipLimit=3.0, tileGridSize=(8, 8)).apply(l)
        enhanced = cv2.cvtColor(cv2.merge((l, a, b)), cv2.COLOR_LAB2BGR)
        return cv2.convertScaleAbs(enhanced, alpha=1.18, beta=-12)

    if mode == "camscanner_bw":
        small = cv2.resize(out, (1654, 2339), interpolation=cv2.INTER_AREA)
        gray = cv2.cvtColor(small, cv2.COLOR_BGR2GRAY)
        bw = cv2.adaptiveThreshold(gray, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 41, 14)
        return cv2.cvtColor(bw, cv2.COLOR_GRAY2BGR)

    if mode == "camscanner_watermark":
        small = cv2.resize(out, (1654, 2339), interpolation=cv2.INTER_AREA)
        # Stamp "Scanned with CamScanner" near bottom-right below Marker 2
        cv2.putText(
            small,
            "Scanned with CamScanner",
            (1190, 2310),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.85,
            (90, 90, 90),
            2,
            cv2.LINE_AA,
        )
        return small

    return out
