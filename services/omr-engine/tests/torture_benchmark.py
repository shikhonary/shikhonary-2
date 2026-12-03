"""
Real-world Torture Benchmark for Shikhonary OMR Engine.
Measures accuracy on hard scenarios (blue ink, sharp hand shadow, curved/bowed paper,
eraser smudges, partial fiducial occlusion, fine pencil, blurry sheet on crisp desk).

Run inside services/omr-engine:
    python -m tests.torture_benchmark
"""

from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.ingestion import IngestedPage, ingest_batch
from app.main import process_ingested_page
from tests.sheet_renderer import apply_degradation, render_synthetic_sheet
import cv2

TORTURE_SCENARIOS = [
    ("blue_ballpoint_clean", 40, 4, True, True, "blue_ballpoint", "clean", 0),
    ("blue_ballpoint_magic", 50, 4, True, False, "blue_ballpoint", "camscanner_magic", 0),
    ("sharp_hand_shadow", 40, 4, True, True, "solid_pen", "sharp_hand_shadow", 0),
    ("book_curl_bow", 50, 4, True, False, "solid_pen", "book_curl_bow", 0),
    ("fine_pencil_clean", 40, 4, True, False, "fine_pencil", "clean", 0),
    ("eraser_smudge_solid", 40, 4, True, False, "solid_pen", "clean", 3),
    ("partial_fiducial_roll", 40, 4, True, True, "solid_pen", "partial_fiducial", 0),
    ("blurry_sheet_sharp_desk", 40, 4, True, False, "solid_pen", "blurry_sheet_sharp_desk", 0),
]


def run_torture_benchmark(sheets_per_scenario: int = 4) -> dict[str, dict]:
    summary: dict[str, dict] = {}
    print("\n=== SHIKHONARY OMR ENGINE TORTURE BENCHMARK ===")

    for sc_idx, (name, mcq_n, cols, roll, set_c, style, deg, smudges) in enumerate(TORTURE_SCENARIOS):
        aligned = 0
        qr_ok = 0
        roll_tot = 0
        roll_ok = 0
        q_tot = 0
        q_conf = 0
        q_correct = 0
        q_ambig = 0
        smudge_tot = 0
        smudge_ok = 0
        blur_flagged = 0

        for rep in range(sheets_per_scenario):
            seed = 500 + sc_idx * 50 + rep
            raw_img, truth = render_synthetic_sheet(
                mcq_count=mcq_n,
                columns=cols,
                include_roll=roll,
                include_set_code=set_c,
                seed=seed,
                fill_style=style,  # type: ignore[arg-type]
                inject_double_marks=1,
                inject_blanks=2,
                inject_erased_smudges=smudges,
            )
            degraded = apply_degradation(raw_img, deg, seed=seed)  # type: ignore[arg-type]
            ok, buf = cv2.imencode(".png", degraded)
            assert ok
            pages = ingest_batch([(f"{name}_{rep}.png", buf.tobytes())])
            assert len(pages) == 1
            res = process_ingested_page(pages[0], include_preview=False)

            if res.quality.isBlurry or "BLURRY_IMAGE" in res.reviewReasons:
                blur_flagged += 1
            if not res.success:
                continue
            aligned += 1
            if res.qrDecoded:
                qr_ok += 1

            if truth["roll"]:
                for d_idx, exp_d in enumerate(truth["roll"]):
                    roll_tot += 1
                    if res.rollDigits[d_idx].digit == exp_d:
                        roll_ok += 1

            smudge_set = set(truth.get("erased_smudge_questions", []))
            for ans in res.answers:
                exp = truth["answers"][ans.questionNumber]
                q_tot += 1
                if ans.questionNumber in smudge_set:
                    smudge_tot += 1
                    if ans.status == "SELECTED" and ans.selectedOption == exp["selected"]:
                        smudge_ok += 1

                if exp["status"] == "MULTI_MARK":
                    if ans.status in ("MULTI_MARK", "AMBIGUOUS"):
                        q_conf += 1
                        q_correct += 1
                    continue

                if ans.status == "AMBIGUOUS":
                    q_ambig += 1
                    continue

                q_conf += 1
                if ans.status == exp["status"] and ans.selectedOption == exp["selected"]:
                    q_correct += 1

        q_all_acc = (q_correct / q_tot * 100.0) if q_tot else 0.0
        q_conf_acc = (q_correct / q_conf * 100.0) if q_conf else 0.0
        roll_acc = (roll_ok / roll_tot * 100.0) if roll_tot else 100.0
        summary[name] = {
            "aligned": aligned,
            "total": sheets_per_scenario,
            "qr_ok": qr_ok,
            "roll_acc": roll_acc,
            "q_all_acc": q_all_acc,
            "q_conf_acc": q_conf_acc,
            "q_ambig": q_ambig,
            "smudge_ok": smudge_ok,
            "smudge_tot": smudge_tot,
            "blur_flagged": blur_flagged,
        }
        print(
            f"{name:24s} | align={aligned}/{sheets_per_scenario} qr={qr_ok}/{sheets_per_scenario} "
            f"| roll={roll_acc:6.2f}% | ans_all={q_all_acc:6.2f}% conf={q_conf_acc:6.2f}% ambig={q_ambig:3d} "
            f"| smudge={smudge_ok}/{smudge_tot} | blurFlag={blur_flagged}/{sheets_per_scenario}"
        )

    return summary


if __name__ == "__main__":
    run_torture_benchmark()
