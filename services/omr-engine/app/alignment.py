from __future__ import annotations

import threading
from dataclasses import dataclass
from typing import Optional

import cv2
import numpy as np
import zxingcpp

from .templates import (
    CANONICAL_HEIGHT_PX,
    CANONICAL_WIDTH_PX,
    QrPayload,
    decode_qr_payload,
    mm_to_px_len,
    mm_to_px_x,
    mm_to_px_y,
)

# Canonical bounding boxes (in 1880x2720px frame) for ArUco markers ID 0..3.
# Marker size = 11mm = 110px.
# Each marker's 4 corners follow OpenCV ArUco order: [TL, TR, BR, BL].
MARKER_CANONICAL_CORNERS: dict[int, np.ndarray] = {
    0: np.array([[0.0, 0.0], [110.0, 0.0], [110.0, 110.0], [0.0, 110.0]], dtype=np.float32),
    1: np.array([[1770.0, 0.0], [1880.0, 0.0], [1880.0, 110.0], [1770.0, 110.0]], dtype=np.float32),
    2: np.array([[1770.0, 2610.0], [1880.0, 2610.0], [1880.0, 2720.0], [1770.0, 2720.0]], dtype=np.float32),
    3: np.array([[0.0, 2610.0], [110.0, 2610.0], [110.0, 2720.0], [0.0, 2720.0]], dtype=np.float32),
}


@dataclass
class AlignmentResult:
    success: bool
    warped_bgr: Optional[np.ndarray]
    detected_marker_ids: list[int]
    partial_fiducial: bool
    used_manual_corners: bool
    qr_raw: Optional[str]
    qr_payload: Optional[QrPayload]
    failure_reason: Optional[str] = None


def _build_aruco_detector() -> cv2.aruco.ArucoDetector:
    dictionary = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_4X4_50)
    params = cv2.aruco.DetectorParameters()
    params.adaptiveThreshWinSizeMin = 5
    params.adaptiveThreshWinSizeMax = 55
    params.adaptiveThreshWinSizeStep = 6
    params.minMarkerPerimeterRate = 0.015
    params.maxMarkerPerimeterRate = 0.45
    params.polygonalApproxAccuracyRate = 0.04
    params.cornerRefinementMethod = cv2.aruco.CORNER_REFINE_SUBPIX
    params.cornerRefinementWinSize = 5
    params.cornerRefinementMaxIterations = 30
    return cv2.aruco.ArucoDetector(dictionary, params)


_THREAD_LOCAL = threading.local()


def _get_aruco_detector() -> cv2.aruco.ArucoDetector:
    detector = getattr(_THREAD_LOCAL, "aruco_detector", None)
    if detector is None:
        detector = _build_aruco_detector()
        _THREAD_LOCAL.aruco_detector = detector
    return detector


def _get_qr_detector() -> cv2.QRCodeDetector:
    detector = getattr(_THREAD_LOCAL, "qr_detector", None)
    if detector is None:
        detector = cv2.QRCodeDetector()
        _THREAD_LOCAL.qr_detector = detector
    return detector


def _detect_aruco_markers(image_bgr: np.ndarray) -> dict[int, np.ndarray]:
    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)

    # Candidate gray representations ordered from fastest/cleanest to aggressive recovery
    clahe = cv2.createCLAHE(clipLimit=2.2, tileGridSize=(8, 8)).apply(gray)
    blurred_bg = cv2.GaussianBlur(gray, (51, 51), 0)
    norm_gray = np.clip((gray.astype(np.float32) / (blurred_bg.astype(np.float32) + 1.0)) * 235.0, 0, 255).astype(
        np.uint8
    )

    detector = _get_aruco_detector()
    found: dict[int, np.ndarray] = {}

    for candidate in (gray, clahe, norm_gray):
        corners_list, ids, _ = detector.detectMarkers(candidate)
        if ids is None:
            continue
        for corner_arr, mid_arr in zip(corners_list, ids):
            mid = int(mid_arr[0])
            if mid in MARKER_CANONICAL_CORNERS and mid not in found:
                found[mid] = corner_arr[0].astype(np.float32)
        if len(found) == 4:
            break

    return found


def _has_non_collinear_span(marker_ids: list[int]) -> bool:
    """Requires at least 3 markers, or 2 diagonally opposite markers."""
    s = set(marker_ids)
    if len(s) >= 3:
        return True
    return s == {0, 2} or s == {1, 3}


def _is_valid_homography(H: Optional[np.ndarray]) -> bool:
    if H is None or H.shape != (3, 3) or not np.all(np.isfinite(H)):
        return False
    if abs(float(H[2, 2])) < 1e-7:
        return False
    det_upper = float(np.linalg.det(H[:2, :2]))
    return abs(det_upper) > 1e-4


def _warp_from_markers(image_bgr: np.ndarray, markers: dict[int, np.ndarray]) -> Optional[np.ndarray]:
    if not _has_non_collinear_span(list(markers.keys())):
        return None

    src_pts: list[np.ndarray] = []
    dst_pts: list[np.ndarray] = []
    for mid, corners in sorted(markers.items()):
        src_pts.append(corners)
        dst_pts.append(MARKER_CANONICAL_CORNERS[mid])

    src = np.vstack(src_pts).astype(np.float32)
    dst = np.vstack(dst_pts).astype(np.float32)

    H: Optional[np.ndarray] = None
    if len(src) <= 12:
        H, _ = cv2.findHomography(src, dst, method=0)
    else:
        best_err = 1e9
        for method_flag in (0, cv2.RHO, cv2.RANSAC):
            cand_H, _ = cv2.findHomography(src, dst, method=method_flag, ransacReprojThreshold=5.0)
            if not _is_valid_homography(cand_H):
                continue
            projected = cv2.perspectiveTransform(src.reshape(-1, 1, 2), cand_H).reshape(-1, 2)
            med_err = float(np.median(np.linalg.norm(projected - dst, axis=1)))
            if med_err < best_err:
                best_err = med_err
                H = cand_H

    if not _is_valid_homography(H):
        return None

    return cv2.warpPerspective(
        image_bgr,
        H,
        (CANONICAL_WIDTH_PX, CANONICAL_HEIGHT_PX),
        flags=cv2.INTER_CUBIC,
        borderMode=cv2.BORDER_CONSTANT,
        borderValue=(255, 255, 255),
    )


def _warp_from_manual_corners(
    image_bgr: np.ndarray, manual_corners: list[list[float]]
) -> Optional[np.ndarray]:
    """
    `manual_corners` is [[x_tl, y_tl], [x_tr, y_tr], [x_br, y_br], [x_bl, y_bl]]
    in normalized [0..1] image coordinates corresponding to the outer ArUco frame
    (or page corners if adjusted manually).
    """
    if len(manual_corners) != 4:
        return None
    h, w = image_bgr.shape[:2]
    src = np.array([[pt[0] * w, pt[1] * h] for pt in manual_corners], dtype=np.float32)
    dst = np.array(
        [
            [0.0, 0.0],
            [float(CANONICAL_WIDTH_PX), 0.0],
            [float(CANONICAL_WIDTH_PX), float(CANONICAL_HEIGHT_PX)],
            [0.0, float(CANONICAL_HEIGHT_PX)],
        ],
        dtype=np.float32,
    )
    H = cv2.getPerspectiveTransform(src, dst)
    return cv2.warpPerspective(
        image_bgr,
        H,
        (CANONICAL_WIDTH_PX, CANONICAL_HEIGHT_PX),
        flags=cv2.INTER_CUBIC,
        borderMode=cv2.BORDER_CONSTANT,
        borderValue=(255, 255, 255),
    )


def _decode_qr_from_roi(warped_bgr: np.ndarray) -> tuple[Optional[str], Optional[QrPayload]]:
    x0 = max(0, int(mm_to_px_x(154.0) - 70))
    y0 = max(0, int(mm_to_px_y(11.5) - 65))
    x1 = min(CANONICAL_WIDTH_PX, int(mm_to_px_x(154.0) + mm_to_px_len(31.0) + 70))
    y1 = min(CANONICAL_HEIGHT_PX, int(mm_to_px_y(11.5) + mm_to_px_len(31.0) + 70))

    roi = warped_bgr[y0:y1, x0:x1]
    gray_roi = cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY)
    clahe_roi = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(4, 4)).apply(gray_roi)
    up_roi = cv2.resize(gray_roi, None, fx=2.0, fy=2.0, interpolation=cv2.INTER_CUBIC)
    blur_up = cv2.GaussianBlur(up_roi, (0, 0), 1.0)
    sharp_up = cv2.addWeighted(up_roi, 1.75, blur_up, -0.75, 0)
    _, otsu_roi = cv2.threshold(up_roi, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
    adap_roi = cv2.adaptiveThreshold(
        up_roi, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 25, 6
    )

    for candidate in (roi, gray_roi, clahe_roi, up_roi, sharp_up, otsu_roi, adap_roi):
        res = zxingcpp.read_barcode(
            candidate,
            formats=zxingcpp.BarcodeFormat.QRCode,
            try_rotate=True,
            try_downscale=True,
        )
        if res is not None and res.text:
            return res.text, decode_qr_payload(res.text)

    # OpenCV fallback
    detector = _get_qr_detector()
    for candidate in (gray_roi, clahe_roi, sharp_up, otsu_roi):
        text, _, _ = detector.detectAndDecode(candidate)
        if text:
            return text, decode_qr_payload(text)

    # Full-sheet zxingcpp fallback if QR shifted unexpectedly
    res_full = zxingcpp.read_barcode(
        warped_bgr,
        formats=zxingcpp.BarcodeFormat.QRCode,
        try_rotate=True,
        try_downscale=True,
    )
    if res_full is not None and res_full.text:
        return res_full.text, decode_qr_payload(res_full.text)

    return None, None


def align_and_read_qr(
    image_bgr: np.ndarray,
    manual_corners: Optional[list[list[float]]] = None,
) -> AlignmentResult:
    if manual_corners is not None:
        warped = _warp_from_manual_corners(image_bgr, manual_corners)
        if warped is None:
            return AlignmentResult(
                success=False,
                warped_bgr=None,
                detected_marker_ids=[],
                partial_fiducial=False,
                used_manual_corners=True,
                qr_raw=None,
                qr_payload=None,
                failure_reason="INVALID_MANUAL_CORNERS",
            )
        qr_raw, qr_payload = _decode_qr_from_roi(warped)
        return AlignmentResult(
            success=True,
            warped_bgr=warped,
            detected_marker_ids=[],
            partial_fiducial=False,
            used_manual_corners=True,
            qr_raw=qr_raw,
            qr_payload=qr_payload,
        )

    markers = _detect_aruco_markers(image_bgr)
    detected_ids = sorted(markers.keys())
    warped = _warp_from_markers(image_bgr, markers)

    if warped is None:
        return AlignmentResult(
            success=False,
            warped_bgr=None,
            detected_marker_ids=detected_ids,
            partial_fiducial=False,
            used_manual_corners=False,
            qr_raw=None,
            qr_payload=None,
            failure_reason="CORNER_MARKERS_NOT_FOUND",
        )

    qr_raw, qr_payload = _decode_qr_from_roi(warped)
    return AlignmentResult(
        success=True,
        warped_bgr=warped,
        detected_marker_ids=detected_ids,
        partial_fiducial=len(detected_ids) < 4,
        used_manual_corners=False,
        qr_raw=qr_raw,
        qr_payload=qr_payload,
    )
