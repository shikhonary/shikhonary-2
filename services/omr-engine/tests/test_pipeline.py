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
