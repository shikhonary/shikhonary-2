"""
120-Sheet Accuracy Benchmark for Shikhonary OMR Engine.

Run inside services/omr-engine:
    python -m tests.benchmark
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.ingestion import IngestedPage
from app.main import process_ingested_page
from tests.sheet_renderer import apply_degradation, render_synthetic_sheet

SCENARIOS = [
    (40, 4, True, False, "solid_pen", "clean"),
    (40, 4, True, True, "offcenter_pen", "skew_shadow"),
    (50, 4, True, True, "solid_pen", "camscanner_magic"),
    (60, 4, True, False, "light_pencil", "camscanner_magic"),
    (80, 4, True, False, "solid_pen", "camscanner_watermark"),
    (100, 4, True, False, "offcenter_pen", "clean"),
    (30, 3, True, True, "solid_pen", "rotate_180"),
    (20, 2, False, False, "solid_pen", "rotate_90"),
    (40, 4, True, False, "solid_pen", "camscanner_bw"),
    (50, 4, False, True, "light_pencil", "skew_shadow"),
]


def run_benchmark(sheets_per_scenario: int = 12) -> None:
    total_sheets = 0
    aligned_sheets = 0
    qr_ok = 0

    total_roll_digits = 0
    correct_roll_digits = 0

    total_questions = 0
    confident_questions = 0
    correct_confident = 0
    ambiguous_flagged = 0

    expected_multi = 0
    caught_multi = 0

    for sc_idx, (mcq_n, cols, roll, set_c, style, deg) in enumerate(SCENARIOS):
        for rep in range(sheets_per_scenario):
            seed = sc_idx * 100 + rep + 1
            raw_img, truth = render_synthetic_sheet(
                mcq_count=mcq_n,
                columns=cols,
                include_roll=roll,
                include_set_code=set_c,
                seed=seed,
                fill_style=style,
                inject_double_marks=1,
                inject_blanks=2,
            )
            degraded = apply_degradation(raw_img, deg, seed=seed)
            page = IngestedPage(
                source_filename=f"bench_{sc_idx}_{rep}.jpg",
                page_number=1,
                image_bgr=degraded,
                blur_variance=120.0,
                mean_brightness=200.0,
                is_blurry=False,
            )

            res = process_ingested_page(page, include_preview=False)
            total_sheets += 1
            if not res.success:
                print(f"[FAIL] Sheet {page.sourceFilename} ({deg}) failed: {res.failureReason}")
                continue

            aligned_sheets += 1
            if res.qrDecoded:
                qr_ok += 1

            if truth["roll"]:
                for d_idx, expected_d in enumerate(truth["roll"]):
                    total_roll_digits += 1
                    if res.rollDigits[d_idx].digit == expected_d:
                        correct_roll_digits += 1

            for ans in res.answers:
                exp = truth["answers"][ans.questionNumber]
                total_questions += 1

                if exp["status"] == "MULTI_MARK":
                    expected_multi += 1
                    if ans.status in ("MULTI_MARK", "AMBIGUOUS"):
                        caught_multi += 1
                        correct_confident += 1
                        confident_questions += 1
                    continue

                if ans.status == "AMBIGUOUS":
                    ambiguous_flagged += 1
                    continue

                confident_questions += 1
                if ans.status == exp["status"] and ans.selectedOption == exp["selected"]:
                    correct_confident += 1
                else:
                    print(
                        f"[MISREAD] {page.sourceFilename} ({deg}, {style}) Q{ans.questionNumber}: "
                        f"got={ans.status}/{ans.selectedOption} exp={exp} scores={ans.scores}"
                    )

    bubble_acc = (correct_confident / confident_questions * 100.0) if confident_questions else 0.0
    roll_acc = (correct_roll_digits / total_roll_digits * 100.0) if total_roll_digits else 100.0
    multi_acc = (caught_multi / expected_multi * 100.0) if expected_multi else 100.0

    print("\n=== SHIKHONARY OMR ENGINE BENCHMARK ===")
    print(f"Sheets processed : {aligned_sheets}/{total_sheets}")
    print(f"QR decode rate   : {qr_ok}/{total_sheets}")
    print(f"Roll digit acc   : {correct_roll_digits}/{total_roll_digits} ({roll_acc:.2f}%)")
    print(f"Double-mark catch: {caught_multi}/{expected_multi} ({multi_acc:.2f}%)")
    print(f"Ambiguous flagged: {ambiguous_flagged}/{total_questions}")
    print(f"Confident acc    : {correct_confident}/{confident_questions} ({bubble_acc:.2f}%)")

    assert aligned_sheets == total_sheets, "Alignment failure on benchmark sheets"
    assert bubble_acc >= 99.0, f"Accuracy {bubble_acc:.2f}% fell below 99.0% target"
    assert roll_acc >= 99.0, f"Roll accuracy {roll_acc:.2f}% fell below 99.0% target"
    assert multi_acc >= 99.0, f"Double-mark catch {multi_acc:.2f}% fell below 99.0% target"


if __name__ == "__main__":
    run_benchmark()
