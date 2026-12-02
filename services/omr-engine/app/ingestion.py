from __future__ import annotations

import io
import zipfile
from dataclasses import dataclass
from typing import Iterable

import cv2
import fitz  # PyMuPDF
import numpy as np
from PIL import Image, ImageOps

from .config import settings

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff"}


@dataclass
class IngestedPage:
    source_filename: str
    page_number: int
    image_bgr: np.ndarray
    blur_variance: float
    mean_brightness: float
    is_blurry: bool


def _compute_quality(image_bgr: np.ndarray) -> tuple[float, float, bool]:
    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
    # Resize to standard width for scale-invariant Laplacian variance
    h, w = gray.shape[:2]
    if w > 1200:
        scale = 1200.0 / w
        gray_q = cv2.resize(gray, (1200, max(1, int(h * scale))), interpolation=cv2.INTER_AREA)
    else:
        gray_q = gray

    blur_var = float(cv2.Laplacian(gray_q, cv2.CV_64F).var())
    mean_bright = float(np.mean(gray_q))
    return round(blur_var, 2), round(mean_bright, 2), blur_var < settings.min_laplacian_blur_var


def _cap_dimensions(image_bgr: np.ndarray) -> np.ndarray:
    h, w = image_bgr.shape[:2]
    max_dim = max(h, w)
    if max_dim <= settings.max_image_dim:
        return image_bgr
    scale = settings.max_image_dim / float(max_dim)
    return cv2.resize(
        image_bgr,
        (max(1, int(w * scale)), max(1, int(h * scale))),
        interpolation=cv2.INTER_AREA,
    )


def _decode_image_bytes(data: bytes, filename: str, page_number: int = 1) -> IngestedPage:
    pil_img = Image.open(io.BytesIO(data))
    pil_img = ImageOps.exif_transpose(pil_img)
    if pil_img.mode != "RGB":
        pil_img = pil_img.convert("RGB")
    rgb = np.array(pil_img)
    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    bgr = _cap_dimensions(bgr)
    blur_var, mean_bright, is_blurry = _compute_quality(bgr)
    return IngestedPage(
        source_filename=filename,
        page_number=page_number,
        image_bgr=bgr,
        blur_variance=blur_var,
        mean_brightness=mean_bright,
        is_blurry=is_blurry,
    )


def _decode_pdf_bytes(data: bytes, filename: str) -> list[IngestedPage]:
    pages: list[IngestedPage] = []
    doc = fitz.open(stream=data, filetype="pdf")
    try:
        zoom = settings.pdf_render_dpi / 72.0
        matrix = fitz.Matrix(zoom, zoom)
        limit = min(len(doc), settings.max_pdf_pages)
        for idx in range(limit):
            page = doc[idx]
            pix = page.get_pixmap(matrix=matrix, alpha=False)
            rgb = np.frombuffer(pix.samples, dtype=np.uint8).reshape(pix.height, pix.width, pix.n)
            if pix.n == 4:
                bgr = cv2.cvtColor(rgb, cv2.COLOR_RGBA2BGR)
            elif pix.n == 1:
                bgr = cv2.cvtColor(rgb, cv2.COLOR_GRAY2BGR)
            else:
                bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
            bgr = _cap_dimensions(bgr)
            blur_var, mean_bright, is_blurry = _compute_quality(bgr)
            pages.append(
                IngestedPage(
                    source_filename=filename,
                    page_number=idx + 1,
                    image_bgr=bgr,
                    blur_variance=blur_var,
                    mean_brightness=mean_bright,
                    is_blurry=is_blurry,
                )
            )
    finally:
        doc.close()
    return pages


def ingest_upload(filename: str, data: bytes) -> list[IngestedPage]:
    lower = (filename or "upload.jpg").lower()

    if lower.endswith(".pdf") or data[:4] == b"%PDF":
        return _decode_pdf_bytes(data, filename)

    if lower.endswith(".zip") or data[:4] == b"PK\x03\x04":
        pages: list[IngestedPage] = []
        with zipfile.ZipFile(io.BytesIO(data)) as zf:
            for member in sorted(zf.namelist()):
                if member.endswith("/") or member.startswith("__MACOSX"):
                    continue
                ext = "." + member.rsplit(".", 1)[-1].lower() if "." in member else ""
                if ext == ".pdf":
                    pages.extend(_decode_pdf_bytes(zf.read(member), member))
                elif ext in IMAGE_EXTENSIONS:
                    pages.append(_decode_image_bytes(zf.read(member), member, 1))
        return pages

    return [_decode_image_bytes(data, filename, 1)]


def ingest_batch(files: Iterable[tuple[str, bytes]]) -> list[IngestedPage]:
    all_pages: list[IngestedPage] = []
    for fname, raw in files:
        all_pages.extend(ingest_upload(fname, raw))
    return all_pages
