"""
Exact Python mirror of `packages/utils/src/omr/templates.ts`.

All coordinates are defined in millimeters on an A4 portrait page (210mm x 297mm)
and converted 1:1 into canonical warped frame pixels (10 px/mm) relative to the
outer fiducial origin (11mm, 11mm) -> 1880 x 2720 px.
"""

from __future__ import annotations

import json
import math
from dataclasses import dataclass
from typing import Literal, Optional

OMR_SHEET_VERSION = 2
PAGE_WIDTH_MM = 210.0
PAGE_HEIGHT_MM = 297.0

ORIGIN_X_MM = 11.0
ORIGIN_Y_MM = 11.0
FRAME_WIDTH_MM = 188.0
FRAME_HEIGHT_MM = 272.0
PX_PER_MM = 10.0
CANONICAL_WIDTH_PX = 1880
CANONICAL_HEIGHT_PX = 2720

OPTION_LABELS_BN = ("ক", "খ", "গ", "ঘ")
SET_LABELS_BN = ("ক", "খ", "গ", "ঘ")


def _round_mm(val: float) -> float:
    return round(val * 100.0) / 100.0


def mm_to_px_x(x_mm: float) -> float:
    return (x_mm - ORIGIN_X_MM) * PX_PER_MM


def mm_to_px_y(y_mm: float) -> float:
    return (y_mm - ORIGIN_Y_MM) * PX_PER_MM


def mm_to_px_len(length_mm: float) -> float:
    return length_mm * PX_PER_MM


def clamp_mcq_count(mcq_count: Optional[int], columns: Literal[2, 3, 4]) -> int:
    max_for_cols = columns * 25
    if mcq_count is None or mcq_count < 1:
        return min(40, max_for_cols)
    return max(1, min(int(mcq_count), max_for_cols))


@dataclass(frozen=True)
class RectMm:
    x_mm: float
    y_mm: float
    width_mm: float
    height_mm: float


@dataclass(frozen=True)
class BubbleSpec:
    cx_mm: float
    cy_mm: float
    radius_mm: float
    label: str
    value_index: int


@dataclass(frozen=True)
class FiducialSpec:
    id: int
    role: str
    x_mm: float
    y_mm: float
    size_mm: float


@dataclass(frozen=True)
class RowTickSpec:
    row_in_column: int
    rect: RectMm


@dataclass(frozen=True)
class ColumnTimingSpec:
    column_index: int
    top_bar: RectMm
    row_ticks: list[RowTickSpec]


@dataclass(frozen=True)
class QuestionRowSpec:
    question_number: int
    column_index: int
    row_in_column: int
    bubbles: list[BubbleSpec]


@dataclass(frozen=True)
class RollDigitColumnSpec:
    digit_index: int
    bubbles: list[BubbleSpec]


@dataclass(frozen=True)
class OmrTemplateSpec:
    version: int
    fiducials: list[FiducialSpec]
    qr_box: RectMm
    roll_enabled: bool
    roll_columns: list[RollDigitColumnSpec]
    set_code_enabled: bool
    set_code_bubbles: list[BubbleSpec]
    columns: Literal[2, 3, 4]
    mcq_count: int
    start_question: int
    sheet_page: int
    total_sheet_pages: int
    total_exam_questions: int
    rows_per_column: int
    row_pitch_mm: float
    bubble_radius_mm: float
    timing_marks: list[ColumnTimingSpec]
    questions: list[QuestionRowSpec]


@dataclass(frozen=True)
class QrPayload:
    v: int
    p: str
    n: int
    c: Literal[2, 3, 4]
    r: Literal[0, 6]
    s: Literal[0, 1]
    q: int = 1
    pg: int = 1
    tp: int = 1
    tot: int = 40


def decode_qr_payload(raw: str) -> Optional[QrPayload]:
    trimmed = (raw or "").strip()
    if not trimmed:
        return None

    if trimmed.startswith(("2|", "1|")):
        parts = trimmed.split("|")
        if len(parts) >= 6:
            try:
                raw_c = int(parts[3])
            except ValueError:
                raw_c = 4
            c: Literal[2, 3, 4] = raw_c if raw_c in (2, 3, 4) else 4
            try:
                raw_n = int(parts[2])
            except ValueError:
                raw_n = 40
            n = clamp_mcq_count(raw_n, c)
            p = parts[1].strip() or "unknown"
            r: Literal[0, 6] = 0 if parts[4].strip() == "0" else 6
            s: Literal[0, 1] = 1 if parts[5].strip() == "1" else 0
            q = 1
            pg = 1
            tp = 1
            tot = n
            if len(parts) >= 10:
                try:
                    q = max(1, int(parts[6]))
                    tp = max(1, int(parts[8]))
                    pg = max(1, min(tp, int(parts[7])))
                    tot = max(n, min(100, int(parts[9])))
                except ValueError:
                    q, pg, tp, tot = 1, 1, 1, n
            return QrPayload(v=OMR_SHEET_VERSION, p=p, n=n, c=c, r=r, s=s, q=q, pg=pg, tp=tp, tot=tot)

    try:
        parsed = json.loads(trimmed)
        if not isinstance(parsed, dict):
            return None
        raw_c = parsed.get("c", 4)
        c = raw_c if raw_c in (2, 3, 4) else 4
        raw_n = parsed.get("n", 40)
        n = clamp_mcq_count(int(raw_n) if isinstance(raw_n, (int, float)) else 40, c)
        p = str(parsed.get("p") or "unknown").strip() or "unknown"
        r = 0 if parsed.get("r") == 0 else 6
        s = 1 if parsed.get("s") == 1 else 0
        raw_q = parsed.get("q", 1)
        raw_pg = parsed.get("pg", 1)
        raw_tp = parsed.get("tp", 1)
        raw_tot = parsed.get("tot", n)
        q = max(1, int(raw_q)) if isinstance(raw_q, (int, float)) else 1
        tp = max(1, int(raw_tp)) if isinstance(raw_tp, (int, float)) else 1
        pg = max(1, min(tp, int(raw_pg))) if isinstance(raw_pg, (int, float)) else 1
        tot = max(n, min(100, int(raw_tot))) if isinstance(raw_tot, (int, float)) else n
        return QrPayload(v=OMR_SHEET_VERSION, p=p, n=n, c=c, r=r, s=s, q=q, pg=pg, tp=tp, tot=tot)
    except Exception:
        return None


def build_omr_template_spec(
    mcq_count: int = 40,
    columns: Literal[2, 3, 4] = 4,
    include_roll_number: bool = True,
    include_set_code: bool = False,
    start_question: int = 1,
    sheet_page: int = 1,
    total_sheet_pages: int = 1,
    total_exam_questions: Optional[int] = None,
) -> OmrTemplateSpec:
    cols: Literal[2, 3, 4] = columns if columns in (2, 3, 4) else 4
    count = clamp_mcq_count(mcq_count, cols)
    start_q_offset = max(1, int(start_question))
    tp = max(1, min(4, int(total_sheet_pages)))
    pg = max(1, min(tp, int(sheet_page)))
    tot = max(count, min(100, int(total_exam_questions or count)))

    fiducials = [
        FiducialSpec(id=0, role="TL", x_mm=11.0, y_mm=11.0, size_mm=11.0),
        FiducialSpec(id=1, role="TR", x_mm=188.0, y_mm=11.0, size_mm=11.0),
        FiducialSpec(id=2, role="BR", x_mm=188.0, y_mm=272.0, size_mm=11.0),
        FiducialSpec(id=3, role="BL", x_mm=11.0, y_mm=272.0, size_mm=11.0),
    ]

    qr_box = RectMm(x_mm=154.0, y_mm=11.5, width_mm=31.0, height_mm=31.0)

    roll_columns: list[RollDigitColumnSpec] = []
    if include_roll_number:
        start_x = 29.5
        col_pitch = 11.8
        first_bubble_y = 66.5
        row_pitch = 4.45
        roll_radius = 1.85

        for d_col in range(6):
            cx = _round_mm(start_x + d_col * col_pitch)
            bubbles = [
                BubbleSpec(
                    cx_mm=cx,
                    cy_mm=_round_mm(first_bubble_y + num * row_pitch),
                    radius_mm=roll_radius,
                    label=str(num),
                    value_index=num,
                )
                for num in range(10)
            ]
            roll_columns.append(RollDigitColumnSpec(digit_index=d_col, bubbles=bubbles))

    set_box_x = 103.0 if include_roll_number else 20.0
    set_box_y = 47.5
    set_bubbles: list[BubbleSpec] = []
    if include_set_code:
        start_x = set_box_x + 22.0
        cy = set_box_y + 15.5
        for opt in range(4):
            set_bubbles.append(
                BubbleSpec(
                    cx_mm=_round_mm(start_x + opt * 14.5),
                    cy_mm=_round_mm(cy),
                    radius_mm=2.35,
                    label=SET_LABELS_BN[opt],
                    value_index=opt,
                )
            )

    divider_y = 113.0 if include_roll_number else (74.5 if include_set_code else 47.5)
    zone_top = divider_y + 3.5
    zone_bottom = 267.0
    zone_left = 16.0
    zone_width = 178.0

    rows_per_col = math.ceil(count / cols)
    grid_header_offset = 10.5
    available_height = zone_bottom - (zone_top + grid_header_offset)
    row_pitch_mm = _round_mm(min(11.4, available_height / max(rows_per_col, 1)))
    bubble_radius_mm = (
        2.45
        if row_pitch_mm >= 7.0
        else _round_mm(max(1.85, (row_pitch_mm - 1.35) / 2.0))
    )

    col_slot_width = zone_width / cols
    opt_spacing = 8.0 if cols == 2 else (7.2 if cols == 3 else 6.6)
    label_width = 8.5
    content_block_width = label_width + 2.5 + opt_spacing * 3.0 + bubble_radius_mm * 2.0
    grid_start_y = _round_mm(zone_top + grid_header_offset + row_pitch_mm * 0.5)

    timing_marks: list[ColumnTimingSpec] = []
    questions: list[QuestionRowSpec] = []

    for col_idx in range(cols):
        slot_origin_x = zone_left + col_idx * col_slot_width
        block_left_x = slot_origin_x + (col_slot_width - content_block_width) / 2.0
        first_bubble_cx = _round_mm(block_left_x + label_width + 2.5 + bubble_radius_mm)

        top_bar = RectMm(
            x_mm=_round_mm(first_bubble_cx - 2.5),
            y_mm=_round_mm(zone_top + 5.2),
            width_mm=5.0,
            height_mm=1.6,
        )

        row_ticks: list[RowTickSpec] = []
        start_q = col_idx * rows_per_col
        end_q = min(start_q + rows_per_col, count)

        for q_idx in range(start_q, end_q):
            row_in_col = q_idx - start_q
            q_num = start_q_offset + q_idx
            cy = _round_mm(grid_start_y + row_in_col * row_pitch_mm)

            if row_in_col == 0 or (row_in_col + 1) % 5 == 0:
                row_ticks.append(
                    RowTickSpec(
                        row_in_column=row_in_col,
                        rect=RectMm(
                            x_mm=_round_mm(block_left_x - 3.2),
                            y_mm=_round_mm(cy - 0.6),
                            width_mm=2.2,
                            height_mm=1.2,
                        ),
                    )
                )

            bubbles = [
                BubbleSpec(
                    cx_mm=_round_mm(first_bubble_cx + opt_idx * opt_spacing),
                    cy_mm=cy,
                    radius_mm=bubble_radius_mm,
                    label=OPTION_LABELS_BN[opt_idx],
                    value_index=opt_idx,
                )
                for opt_idx in range(4)
            ]

            questions.append(
                QuestionRowSpec(
                    question_number=q_num,
                    column_index=col_idx,
                    row_in_column=row_in_col,
                    bubbles=bubbles,
                )
            )

        timing_marks.append(
            ColumnTimingSpec(column_index=col_idx, top_bar=top_bar, row_ticks=row_ticks)
        )

    return OmrTemplateSpec(
        version=OMR_SHEET_VERSION,
        fiducials=fiducials,
        qr_box=qr_box,
        roll_enabled=include_roll_number,
        roll_columns=roll_columns,
        set_code_enabled=include_set_code,
        set_code_bubbles=set_bubbles,
        columns=cols,
        mcq_count=count,
        start_question=start_q_offset,
        sheet_page=pg,
        total_sheet_pages=tp,
        total_exam_questions=tot,
        rows_per_column=rows_per_col,
        row_pitch_mm=row_pitch_mm,
        bubble_radius_mm=bubble_radius_mm,
        timing_marks=timing_marks,
        questions=questions,
    )
