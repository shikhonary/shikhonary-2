from __future__ import annotations

from typing import Literal, Optional
from pydantic import BaseModel


class PageQuality(BaseModel):
    blurVariance: float
    meanBrightness: float
    isBlurry: bool


class QrMetadata(BaseModel):
    paperId: str
    mcqCount: int
    columns: Literal[2, 3, 4]
    rollDigits: Literal[0, 6]
    hasSetCode: bool
    startQuestion: int = 1
    sheetPage: int = 1
    totalSheetPages: int = 1
    totalExamQuestions: Optional[int] = None


class AnswerDetection(BaseModel):
    questionNumber: int
    selectedOption: Optional[str]
    markedOptions: list[str] = []
    bestGuess: Optional[str]
    status: Literal["SELECTED", "BLANK", "MULTI_MARK", "AMBIGUOUS"]
    confidence: float
    scores: list[float]
    cropBase64: Optional[str] = None


class RollDigitDetection(BaseModel):
    digitIndex: int
    digit: Optional[str]
    bestGuess: Optional[str]
    status: Literal["SELECTED", "BLANK", "MULTI_MARK", "AMBIGUOUS"]
    confidence: float


class SetCodeDetection(BaseModel):
    selectedSet: Optional[str]
    bestGuess: Optional[str]
    status: Literal["SELECTED", "BLANK", "MULTI_MARK", "AMBIGUOUS"]
    confidence: float


class ScannedPageResult(BaseModel):
    sourceFilename: str
    pageNumber: int
    success: bool
    failureReason: Optional[str] = None
    reviewReasons: list[str] = []
    quality: PageQuality
    detectedMarkerIds: list[int] = []
    partialFiducial: bool = False
    usedManualCorners: bool = False
    qrDecoded: bool = False
    qrMetadata: Optional[QrMetadata] = None
    rollNumber: Optional[str] = None
    rollNeedsReview: bool = False
    rollDigits: list[RollDigitDetection] = []
    rollCropBase64: Optional[str] = None
    setCode: Optional[SetCodeDetection] = None
    answers: list[AnswerDetection] = []
    ambiguousCount: int = 0
    multiMarkCount: int = 0
    averageConfidence: float = 0.0
    warpedPreviewBase64: Optional[str] = None
    rawPreviewBase64: Optional[str] = None


class ScanBatchResponse(BaseModel):
    totalPages: int
    succeededPages: int
    failedPages: int
    results: list[ScannedPageResult]
