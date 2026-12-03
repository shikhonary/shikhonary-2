from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
import json
import os
from typing import Literal, Optional

import anyio
import cv2
import numpy as np
from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile

from .alignment import align_and_read_qr
from .config import settings
from .ingestion import IngestedPage, ingest_batch
from .models import PageQuality, QrMetadata, ScanBatchResponse, ScannedPageResult
from .scoring import _encode_jpeg_b64, score_warped_sheet
from .templates import build_omr_template_spec, mm_to_px_x, mm_to_px_y

app = FastAPI(
    title="Shikhonary OMR Engine",
    version="2.0.0",
    docs_url=None,
    redoc_url=None,
)


def _verify_api_key(x_omr_engine_key: Optional[str]) -> None:
    expected = settings.omr_engine_api_key.strip()
    if expected and (x_omr_engine_key or "").strip() != expected:
        raise HTTPException(status_code=401, detail="Invalid OMR engine API key")


def _infer_unreadable_qr_mcq_count(warped_bgr: np.ndarray, include_roll: bool) -> int:
    """
    When QR decoding fails in Quick Verify (no override_mcq_count), distinguish a
    40-question sheet (10 rows/col ending ~238mm) from a 50-question sheet
    (13 rows/col reaching ~262mm) using lower-grid ink density.
    """
    if not include_roll:
        return 40
    y0 = max(0, int(mm_to_px_y(245.0)))
    y1 = min(warped_bgr.shape[0], int(mm_to_px_y(265.0)))
    x0 = max(0, int(mm_to_px_x(25.0)))
    x1 = min(warped_bgr.shape[1], int(mm_to_px_x(180.0)))
    if y1 <= y0 or x1 <= x0:
        return 40
    strip = cv2.cvtColor(warped_bgr[y0:y1, x0:x1], cv2.COLOR_BGR2GRAY)
    th = cv2.adaptiveThreshold(
        strip, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 31, 16
    )
    ink_ratio = float(np.mean(th > 0))
    return 50 if ink_ratio >= 0.015 else 40


def process_ingested_page(
    page: IngestedPage,
    override_mcq_count: Optional[int] = None,
    override_columns: Optional[Literal[2, 3, 4]] = None,
    override_roll: Optional[bool] = None,
    override_set_code: Optional[bool] = None,
    manual_corners: Optional[list[list[float]]] = None,
    include_preview: bool = True,
) -> ScannedPageResult:
    quality = PageQuality(
        blurVariance=page.blur_variance,
        meanBrightness=page.mean_brightness,
        isBlurry=page.is_blurry,
    )

    align = align_and_read_qr(page.image_bgr, manual_corners=manual_corners)
    if not align.success or align.warped_bgr is None:
        return ScannedPageResult(
            sourceFilename=page.source_filename,
            pageNumber=page.page_number,
            success=False,
            failureReason=align.failure_reason or "ALIGNMENT_FAILED",
            reviewReasons=[align.failure_reason or "ALIGNMENT_FAILED"],
            quality=quality,
            detectedMarkerIds=align.detected_marker_ids,
            usedManualCorners=align.used_manual_corners,
            rawPreviewBase64=_encode_jpeg_b64(
                page.image_bgr,
                max_width=settings.preview_width_px,
                quality=settings.preview_jpeg_quality,
            )
            if include_preview
            else None,
        )

    qr = align.qr_payload
    if qr is not None:
        mcq_count = qr.n
        columns = qr.c
        include_roll = qr.r == 6
        include_set_code = qr.s == 1
        start_question = qr.q
        sheet_page = qr.pg
        total_sheet_pages = qr.tp
        total_exam_questions = qr.tot
    else:
        columns = override_columns or 4
        include_roll = override_roll if override_roll is not None else True
        include_set_code = override_set_code if override_set_code is not None else False
        if override_mcq_count is not None and override_mcq_count > 0:
            # Physical pages hold at most 50 questions per sheet when total exam > 50
            mcq_count = (
                (override_mcq_count + 1) // 2
                if override_mcq_count > 50
                else override_mcq_count
            )
        else:
            mcq_count = _infer_unreadable_qr_mcq_count(align.warped_bgr, include_roll)
        start_question = 1
        sheet_page = 1
        total_sheet_pages = 1
        total_exam_questions = mcq_count

    spec = build_omr_template_spec(
        mcq_count=mcq_count,
        columns=columns,
        include_roll_number=include_roll,
        include_set_code=include_set_code,
        start_question=start_question,
        sheet_page=sheet_page,
        total_sheet_pages=total_sheet_pages,
        total_exam_questions=total_exam_questions,
    )

    scored = score_warped_sheet(align.warped_bgr, spec, include_preview=include_preview)

    sheet_blur_var = float(scored.get("sheetBlurVariance", page.blur_variance))
    effective_blur_var = round(min(page.blur_variance, sheet_blur_var), 2)
    is_sheet_blurry = page.is_blurry or (sheet_blur_var < settings.min_sheet_blur_var)
    quality = PageQuality(
        blurVariance=effective_blur_var,
        meanBrightness=page.mean_brightness,
        isBlurry=is_sheet_blurry,
    )

    review_reasons: list[str] = []
    if is_sheet_blurry:
        review_reasons.append("BLURRY_IMAGE")
    if align.partial_fiducial:
        review_reasons.append("PARTIAL_FIDUCIALS")
    if qr is None:
        review_reasons.append("QR_UNREADABLE")
    if scored["rollNeedsReview"]:
        review_reasons.append("ROLL_NEEDS_REVIEW")
    if scored["ambiguousCount"] > 0:
        review_reasons.append("AMBIGUOUS_ANSWERS")
    if scored["multiMarkCount"] > 0:
        review_reasons.append("MULTI_MARKED_ANSWERS")
    if scored["setCode"] and scored["setCode"]["status"] not in ("SELECTED",):
        review_reasons.append("SET_CODE_NEEDS_REVIEW")

    return ScannedPageResult(
        sourceFilename=page.source_filename,
        pageNumber=page.page_number,
        success=True,
        reviewReasons=review_reasons,
        quality=quality,
        detectedMarkerIds=align.detected_marker_ids,
        partialFiducial=align.partial_fiducial,
        usedManualCorners=align.used_manual_corners,
        qrDecoded=qr is not None,
        qrMetadata=QrMetadata(
            paperId=qr.p,
            mcqCount=qr.n,
            columns=qr.c,
            rollDigits=qr.r,
            hasSetCode=qr.s == 1,
            startQuestion=qr.q,
            sheetPage=qr.pg,
            totalSheetPages=qr.tp,
            totalExamQuestions=qr.tot,
        )
        if qr is not None
        else None,
        rollNumber=scored["rollNumber"],
        rollNeedsReview=scored["rollNeedsReview"],
        rollDigits=scored["rollDigits"],
        rollCropBase64=scored["rollCropBase64"],
        setCode=scored["setCode"],
        answers=scored["answers"],
        ambiguousCount=scored["ambiguousCount"],
        multiMarkCount=scored["multiMarkCount"],
        averageConfidence=scored["averageConfidence"],
        warpedPreviewBase64=scored["warpedPreviewBase64"],
    )


@app.get("/health")
def health_check() -> dict:
    return {"status": "ok", "version": "2.0.0"}


@app.post("/v1/scan-batch", response_model=ScanBatchResponse)
async def scan_batch(
    files: list[UploadFile] = File(...),
    override_mcq_count: Optional[int] = Form(default=None),
    override_columns: Optional[int] = Form(default=None),
    override_roll: Optional[bool] = Form(default=None),
    override_set_code: Optional[bool] = Form(default=None),
    manual_corners_json: Optional[str] = Form(default=None),
    include_preview: bool = Form(default=True),
    x_omr_engine_key: Optional[str] = Header(default=None),
) -> ScanBatchResponse:
    _verify_api_key(x_omr_engine_key)

    manual_corners: Optional[list[list[float]]] = None
    if manual_corners_json:
        try:
            parsed = json.loads(manual_corners_json)
            if isinstance(parsed, list) and len(parsed) == 4:
                manual_corners = [[float(pt[0]), float(pt[1])] for pt in parsed]
        except Exception as exc:
            raise HTTPException(status_code=400, detail="Invalid manual_corners_json") from exc

    cols_override: Optional[Literal[2, 3, 4]] = (
        override_columns if override_columns in (2, 3, 4) else None  # type: ignore[assignment]
    )

    raw_files: list[tuple[str, bytes]] = []
    for f in files:
        content = await f.read()
        if content:
            raw_files.append((f.filename or "sheet.jpg", content))

    if not raw_files:
        raise HTTPException(status_code=400, detail="No non-empty files uploaded")

    def _process_pages_batch() -> list[ScannedPageResult]:
        pages = ingest_batch(raw_files)
        if not pages:
            return []

        def _worker(page: IngestedPage) -> ScannedPageResult:
            return process_ingested_page(
                page,
                override_mcq_count=override_mcq_count,
                override_columns=cols_override,
                override_roll=override_roll,
                override_set_code=override_set_code,
                manual_corners=manual_corners if len(pages) == 1 else None,
                include_preview=include_preview,
            )

        max_workers = max(1, min(settings.max_batch_threads, os.cpu_count() or 2, len(pages)))
        if max_workers <= 1:
            return [_worker(p) for p in pages]
        with ThreadPoolExecutor(max_workers=max_workers) as executor:
            return list(executor.map(_worker, pages))

    results = await anyio.to_thread.run_sync(_process_pages_batch)

    succeeded = sum(1 for r in results if r.success)
    return ScanBatchResponse(
        totalPages=len(results),
        succeededPages=succeeded,
        failedPages=len(results) - succeeded,
        results=results,
    )
