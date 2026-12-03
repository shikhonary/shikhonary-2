from __future__ import annotations

import io
import json
import zipfile

import cv2
import fitz
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app
from tests.sheet_renderer import apply_degradation, render_synthetic_sheet

client = TestClient(app)


def _encode_png(img_bgr) -> bytes:
    ok, buf = cv2.imencode(".png", img_bgr)
    assert ok
    return buf.tobytes()


def test_health_endpoint():
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_api_key_enforcement(monkeypatch):
    monkeypatch.setattr(settings, "omr_engine_api_key", "secret-123")
    raw, _ = render_synthetic_sheet(mcq_count=20, columns=2, seed=1)
    png = _encode_png(apply_degradation(raw, "clean"))

    res_unauth = client.post("/v1/scan-batch", files=[("files", ("s.png", png, "image/png"))])
    assert res_unauth.status_code == 401

    res_ok = client.post(
        "/v1/scan-batch",
        headers={"X-OMR-Engine-Key": "secret-123"},
        files=[("files", ("s.png", png, "image/png"))],
    )
    assert res_ok.status_code == 200


def test_scan_multipage_pdf_and_accuracy():
    doc = fitz.open()
    truths = []
    for i in range(3):
        raw, truth = render_synthetic_sheet(
            mcq_count=40,
            columns=4,
            include_roll=True,
            include_set_code=True,
            seed=10 + i,
        )
        truths.append(truth)
        png = _encode_png(apply_degradation(raw, "camscanner_magic" if i == 1 else "clean"))
        page = doc.new_page(width=595, height=842)
        page.insert_image(page.rect, stream=png)

    pdf_bytes = doc.tobytes()
    doc.close()

    res = client.post(
        "/v1/scan-batch",
        files=[("files", ("camscanner_batch.pdf", pdf_bytes, "application/pdf"))],
        data={"include_preview": "false"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["totalPages"] == 3
    assert body["succeededPages"] == 3

    for idx, page_res in enumerate(body["results"]):
        assert page_res["qrDecoded"] is True
        assert page_res["rollNumber"] == truths[idx]["roll"]
        assert page_res["setCode"]["selectedSet"] == truths[idx]["set_code"]
        for ans in page_res["answers"]:
            exp = truths[idx]["answers"][ans["questionNumber"]]
            if exp["status"] == "MULTI_MARK":
                assert ans["status"] in ("MULTI_MARK", "AMBIGUOUS")
            else:
                assert ans["status"] == exp["status"]
                assert ans["selectedOption"] == exp["selected"]


def test_zip_batch_upload():
    raw, truth = render_synthetic_sheet(mcq_count=30, columns=3, seed=77)
    png = _encode_png(apply_degradation(raw, "rotate_180"))
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        zf.writestr("sheet_1.png", png)

    res = client.post(
        "/v1/scan-batch",
        files=[("files", ("batch.zip", buf.getvalue(), "application/zip"))],
        data={"include_preview": "false"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["succeededPages"] == 1
    assert data["results"][0]["rollNumber"] == truth["roll"]


def test_manual_corners_override():
    raw, truth = render_synthetic_sheet(mcq_count=40, columns=4, seed=91)
    # Crop out the ArUco markers completely? Instead test normalized corners matching fiducial frame [11/210 .. 199/210, 11/297 .. 283/297]
    clean = apply_degradation(raw, "clean")
    png = _encode_png(clean)
    manual = [
        [11.0 / 210.0, 11.0 / 297.0],
        [199.0 / 210.0, 11.0 / 297.0],
        [199.0 / 210.0, 283.0 / 297.0],
        [11.0 / 210.0, 283.0 / 297.0],
    ]
    res = client.post(
        "/v1/scan-batch",
        files=[("files", ("manual.png", png, "image/png"))],
        data={"manual_corners_json": json.dumps(manual), "include_preview": "false"},
    )
    assert res.status_code == 200
    page_res = res.json()["results"][0]
    assert page_res["success"] is True
    assert page_res["usedManualCorners"] is True
    assert page_res["rollNumber"] == truth["roll"]


def test_two_page_100_question_sheet():
    raw1, truth1 = render_synthetic_sheet(
        mcq_count=50,
        columns=4,
        include_roll=True,
        include_set_code=True,
        seed=201,
        start_question=1,
        sheet_page=1,
        total_sheet_pages=2,
        total_exam_questions=100,
    )
    raw2, truth2 = render_synthetic_sheet(
        mcq_count=50,
        columns=4,
        include_roll=True,
        include_set_code=True,
        seed=201,
        start_question=51,
        sheet_page=2,
        total_sheet_pages=2,
        total_exam_questions=100,
    )

    png1 = _encode_png(apply_degradation(raw1, "clean"))
    png2 = _encode_png(apply_degradation(raw2, "skew_shadow"))

    # Even if session override asks for 30 questions (base-OMR reuse), QR physical layout wins
    res = client.post(
        "/v1/scan-batch",
        files=[
            ("files", ("p1.png", png1, "image/png")),
            ("files", ("p2.png", png2, "image/png")),
        ],
        data={"override_mcq_count": "30", "include_preview": "false"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["succeededPages"] == 2
    r1, r2 = body["results"]
    assert r1["qrMetadata"]["startQuestion"] == 1
    assert r1["qrMetadata"]["sheetPage"] == 1
    assert r1["qrMetadata"]["totalSheetPages"] == 2
    assert r1["qrMetadata"]["totalExamQuestions"] == 100
    assert [a["questionNumber"] for a in r1["answers"]] == list(range(1, 51))

    assert r2["qrMetadata"]["startQuestion"] == 51
    assert r2["qrMetadata"]["sheetPage"] == 2
    assert r2["qrMetadata"]["totalSheetPages"] == 2
    assert r2["qrMetadata"]["totalExamQuestions"] == 100
    assert [a["questionNumber"] for a in r2["answers"]] == list(range(51, 101))

    for ans in r2["answers"]:
        exp = truth2["answers"][ans["questionNumber"]]
        if exp["status"] == "MULTI_MARK":
            assert ans["status"] in ("MULTI_MARK", "AMBIGUOUS")
        else:
            assert ans["status"] == exp["status"]
            assert ans["selectedOption"] == exp["selected"]


def test_real_world_hard_degradations():
    cases = [
        ("book_curl_bow", "solid_pen", 0),
        ("camscanner_magic", "blue_ballpoint", 0),
        ("clean", "fine_pencil", 0),
        ("sharp_hand_shadow", "solid_pen", 0),
        ("clean", "solid_pen", 3),
    ]
    files = []
    truths = []
    for idx, (deg, style, smudges) in enumerate(cases):
        raw, truth = render_synthetic_sheet(
            mcq_count=40,
            columns=4,
            include_roll=True,
            include_set_code=idx % 2 == 0,
            seed=700 + idx,
            fill_style=style,  # type: ignore[arg-type]
            inject_double_marks=1,
            inject_blanks=2,
            inject_erased_smudges=smudges,
        )
        truths.append(truth)
        png = _encode_png(apply_degradation(raw, deg, seed=700 + idx))  # type: ignore[arg-type]
        files.append(("files", (f"hard_{idx}_{deg}.png", png, "image/png")))

    res = client.post("/v1/scan-batch", files=files, data={"include_preview": "false"})
    assert res.status_code == 200
    body = res.json()
    assert body["totalPages"] == len(cases)
    assert body["succeededPages"] == len(cases)

    for idx, page_res in enumerate(body["results"]):
        truth = truths[idx]
        assert page_res["qrDecoded"] is True
        assert page_res["rollNumber"] == truth["roll"]
        for ans in page_res["answers"]:
            exp = truth["answers"][ans["questionNumber"]]
            if exp["status"] == "MULTI_MARK":
                assert ans["status"] in ("MULTI_MARK", "AMBIGUOUS")
            else:
                assert ans["status"] == exp["status"]
                assert ans["selectedOption"] == exp["selected"]


def test_blurry_sheet_on_sharp_desk_flagged():
    raw, truth = render_synthetic_sheet(mcq_count=40, columns=4, include_roll=True, seed=850)
    png = _encode_png(apply_degradation(raw, "blurry_sheet_sharp_desk", seed=850))
    res = client.post(
        "/v1/scan-batch",
        files=[("files", ("blurry_desk.png", png, "image/png"))],
        data={"include_preview": "false"},
    )
    assert res.status_code == 200
    page_res = res.json()["results"][0]
    assert page_res["success"] is True
    assert page_res["quality"]["isBlurry"] is True
    assert "BLURRY_IMAGE" in page_res["reviewReasons"]
    assert page_res["rollNumber"] == truth["roll"]


def test_multipage_pdf_concurrent_batch_ordering():
    doc = fitz.open()
    truths = []
    for i in range(6):
        raw, truth = render_synthetic_sheet(
            mcq_count=40,
            columns=4,
            include_roll=True,
            include_set_code=True,
            seed=920 + i,
            fill_style="blue_ballpoint" if i % 2 else "solid_pen",
        )
        truths.append(truth)
        png = _encode_png(apply_degradation(raw, "book_curl_bow" if i == 3 else "clean", seed=920 + i))
        page = doc.new_page(width=595, height=842)
        page.insert_image(page.rect, stream=png)

    pdf_bytes = doc.tobytes()
    doc.close()

    res = client.post(
        "/v1/scan-batch",
        files=[("files", ("concurrent_6p.pdf", pdf_bytes, "application/pdf"))],
        data={"include_preview": "false"},
    )
    assert res.status_code == 200
    body = res.json()
    assert body["totalPages"] == 6
    assert body["succeededPages"] == 6
    for idx, page_res in enumerate(body["results"]):
        assert page_res["pageNumber"] == idx + 1
        assert page_res["rollNumber"] == truths[idx]["roll"]
        assert page_res["setCode"]["selectedSet"] == truths[idx]["set_code"]
