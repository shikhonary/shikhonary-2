"use client";

import React, { useMemo } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  buildOmrQrPayload,
  buildOmrSheetPages,
  encodeOmrQrPayload,
  getAruco4x4Matrix,
  getPaperMcqSummary,
  resolveEffectiveOmrColumns,
  toBengaliDigits,
  type ArucoMarkerId,
  type OmrTemplateSpec,
} from "@workspace/utils";
import { useBuilderStore } from "../../../store/use-builder-store";
import { useQuestionPaperById } from "@/modules/question-paper/services/use-question-paper";

export interface OMRBlockProps {
  /** Optional overrides for standalone OMR printing outside Question Paper Builder */
  paperId?: string | null;
  mcqCount?: number;
  columns?: 2 | 3 | 4;
  includeRollNumber?: boolean;
  includeSetCode?: boolean;
  /** Optional 0-based page slice when wrapped inside fixed A4 pagination */
  sheetPageIndex?: number;
  showAppBranding?: boolean;
  institutionName?: string;
  examName?: string;
  subjectName?: string;
  className?: string;
}

const pctX = (mm: number, pageW = 210) => `${(mm / pageW) * 100}%`;
const pctY = (mm: number, pageH = 297) => `${(mm / pageH) * 100}%`;

interface OmrBubbleCircleProps {
  cxMm: number;
  cyMm: number;
  radiusMm: number;
  pageW: number;
  pageH: number;
  borderPx: number;
  fontSize: string;
  fontWeight: number;
  label: string;
}

const OmrBubbleCircle: React.FC<OmrBubbleCircleProps> = ({
  cxMm,
  cyMm,
  radiusMm,
  pageW,
  pageH,
  borderPx,
  fontSize,
  fontWeight,
  label,
}) => (
  <div
    style={{
      position: "absolute",
      left: pctX(cxMm - radiusMm, pageW),
      top: pctY(cyMm - radiusMm, pageH),
      width: pctX(radiusMm * 2, pageW),
      height: pctY(radiusMm * 2, pageH),
      borderRadius: "9999px",
      border: `${borderPx}px solid #000000`,
      boxSizing: "border-box",
      display: "grid",
      placeItems: "center",
      padding: 0,
      fontSize,
      lineHeight: 1,
      fontWeight,
      color: "#000000",
      backgroundColor: "#ffffff",
    }}
  >
    <span
      className="flex items-center justify-center w-full h-full text-center select-none"
      style={{
        lineHeight: 1,
        padding: 0,
        margin: 0,
        transform: "translateY(0.095em)",
      }}
    >
      {label}
    </span>
  </div>
);

const ArucoMarkerSvg: React.FC<{ id: ArucoMarkerId }> = ({ id }) => {
  const matrix = useMemo(() => getAruco4x4Matrix(id), [id]);

  return (
    <svg
      viewBox="0 0 6 6"
      className="w-full h-full block"
      shapeRendering="crispEdges"
      aria-label={`ArUco Marker ${id}`}
    >
      <rect x={0} y={0} width={6} height={6} fill="#000000" />
      {matrix.map((row, r) =>
        row.map((cell, c) =>
          cell === 1 ? (
            <rect
              key={`${r}-${c}`}
              x={c}
              y={r}
              width={1}
              height={1}
              fill="#ffffff"
            />
          ) : null,
        ),
      )}
    </svg>
  );
};

export const OMRBlock: React.FC<OMRBlockProps> = (props) => {
  const settings = useBuilderStore((state) => state.settings);
  const storePaperId = useBuilderStore((state) => state.paperId);
  const effectivePaperId = props.paperId !== undefined ? props.paperId : storePaperId;
  const { data: paperQuery } = useQuestionPaperById(effectivePaperId || "");

  const includeRollNumber =
    props.includeRollNumber ?? Boolean(settings.omrSettings?.includeRollNumber ?? true);
  // Set code is only needed on standalone/custom multi-set sheets; Question Papers carry their exact set paperId in QR.
  const includeSetCode = props.includeSetCode ?? false;

  const detectedMcqCount = useMemo(() => {
    if (typeof props.mcqCount === "number" && props.mcqCount > 0) {
      return props.mcqCount;
    }
    return getPaperMcqSummary(paperQuery).effectiveMcqs;
  }, [props.mcqCount, paperQuery]);

  const columns: 2 | 3 | 4 =
    props.columns ??
    resolveEffectiveOmrColumns(detectedMcqCount, settings.omrSettings);

  const pageSpecs = useMemo(
    () =>
      buildOmrSheetPages({
        mcqCount: detectedMcqCount,
        columns,
        includeRollNumber,
        includeSetCode,
      }),
    [detectedMcqCount, columns, includeRollNumber, includeSetCode],
  );

  const visibleSpecs = useMemo(() => {
    if (typeof props.sheetPageIndex === "number") {
      const target = pageSpecs[props.sheetPageIndex];
      return target ? [target] : [];
    }
    return pageSpecs;
  }, [pageSpecs, props.sheetPageIndex]);

  const institutionName = props.institutionName ?? settings.institutionName;
  const examName = props.examName ?? (settings.examName || "পরীক্ষা");
  const subjectName = props.subjectName ?? settings.subjectName;
  const className = props.className ?? settings.className;
  const canRemoveFooterBranding = useBuilderStore((state) => state.canRemoveFooterBranding);
  const showAppBranding = props.showAppBranding ?? (canRemoveFooterBranding ? (settings.showAppBranding ?? true) : true);

  if (visibleSpecs.length === 0) return null;

  if (visibleSpecs.length === 1) {
    return (
      <OmrSinglePageSheet
        spec={visibleSpecs[0]!}
        effectivePaperId={effectivePaperId}
        includeRollNumber={includeRollNumber}
        includeSetCode={includeSetCode}
        institutionName={institutionName}
        examName={examName}
        subjectName={subjectName}
        className={className}
        showAppBranding={showAppBranding}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6 print:gap-0 w-full items-center">
      {visibleSpecs.map((spec) => (
        <OmrSinglePageSheet
          key={`omr-sheet-p-${spec.mcqSection.sheetPage}`}
          spec={spec}
          effectivePaperId={effectivePaperId}
          includeRollNumber={includeRollNumber}
          includeSetCode={includeSetCode}
          institutionName={institutionName}
          examName={examName}
          subjectName={subjectName}
          className={className}
          showAppBranding={showAppBranding}
        />
      ))}
    </div>
  );
};

interface OmrSinglePageSheetProps {
  spec: OmrTemplateSpec;
  effectivePaperId: string | null | undefined;
  includeRollNumber: boolean;
  includeSetCode: boolean;
  institutionName: string;
  examName: string;
  subjectName: string;
  className: string;
  showAppBranding: boolean;
}

const OmrSinglePageSheet: React.FC<OmrSinglePageSheetProps> = ({
  spec,
  effectivePaperId,
  includeRollNumber,
  includeSetCode,
  institutionName,
  examName,
  subjectName,
  className,
  showAppBranding,
}) => {
  const qrString = useMemo(
    () =>
      encodeOmrQrPayload(
        buildOmrQrPayload({
          paperId: effectivePaperId,
          mcqCount: spec.mcqSection.mcqCount,
          columns: spec.mcqSection.columns,
          includeRollNumber,
          includeSetCode,
          startQuestion: spec.mcqSection.startQuestion,
          sheetPage: spec.mcqSection.sheetPage,
          totalSheetPages: spec.mcqSection.totalSheetPages,
          totalExamQuestions: spec.mcqSection.totalExamQuestions,
        }),
      ),
    [
      effectivePaperId,
      spec.mcqSection.mcqCount,
      spec.mcqSection.columns,
      spec.mcqSection.startQuestion,
      spec.mcqSection.sheetPage,
      spec.mcqSection.totalSheetPages,
      spec.mcqSection.totalExamQuestions,
      includeRollNumber,
      includeSetCode,
    ],
  );

  const { widthMm: pageW, heightMm: pageH } = spec.page;
  const endQ = spec.mcqSection.startQuestion + spec.mcqSection.mcqCount - 1;
  const isMultiPage = spec.mcqSection.totalSheetPages > 1;

  return (
    <div
      data-omr-sheet="true"
      data-omr-sheet-page={spec.mcqSection.sheetPage}
      data-omr-version={spec.version}
      data-omr-count={spec.mcqSection.mcqCount}
      data-omr-cols={spec.mcqSection.columns}
      className="relative w-full max-w-[209mm] mx-auto bg-white text-black font-sans select-none overflow-hidden break-inside-avoid break-before-page shrink-0"
      style={{
        aspectRatio: "210 / 297",
        WebkitPrintColorAdjust: "exact",
        printColorAdjust: "exact",
      }}
    >
      {/* ── 4 ArUco (DICT_4X4_50) Corner Fiducials with Safe Quiet Zone ── */}
      {spec.fiducials.map((f) => (
        <div
          key={f.id}
          style={{
            position: "absolute",
            left: pctX(f.xMm, pageW),
            top: pctY(f.yMm, pageH),
            width: pctX(f.sizeMm, pageW),
            height: pctY(f.sizeMm, pageH),
            backgroundColor: "#ffffff",
            outline: "4px solid #ffffff",
            zIndex: 20,
          }}
        >
          <ArucoMarkerSvg id={f.id} />
        </div>
      ))}

      {/* ── Header Zone ─────────────────────────────────────────────────── */}
      <div
        style={{
          position: "absolute",
          left: pctX(spec.headerZone.xMm, pageW),
          top: pctY(spec.headerZone.yMm, pageH),
          width: pctX(spec.headerZone.widthMm, pageW),
          height: pctY(spec.headerZone.heightMm, pageH),
        }}
        className="flex flex-col justify-between pr-2"
      >
        <div>
          <h1 className="text-[17px] leading-tight font-bold text-black truncate">
            {institutionName}
          </h1>
          <p className="text-[13px] font-semibold text-black/90 truncate mt-0.5">
            {isMultiPage
              ? `${examName} — OMR উত্তরপত্র (পৃষ্ঠা ${toBengaliDigits(spec.mcqSection.sheetPage)}/${toBengaliDigits(spec.mcqSection.totalSheetPages)} • প্রশ্ন ${toBengaliDigits(spec.mcqSection.startQuestion)}–${toBengaliDigits(endQ)})`
              : `${examName} — OMR উত্তরপত্র (${toBengaliDigits(spec.mcqSection.mcqCount)}টি প্রশ্ন)`}
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-0.5 text-[12px] text-black/85 mt-1">
            {subjectName && (
              <span>
                <strong>বিষয়:</strong> {subjectName}
              </span>
            )}
            {className && (
              <span>
                <strong>শ্রেণি:</strong> {className}
              </span>
            )}
          </div>
        </div>

        {/* Write-in student name & date line */}
        <div className="flex items-end gap-3 text-[11.5px] pt-1">
          <div className="flex-1 flex items-end gap-1">
            <span className="font-semibold shrink-0">শিক্ষার্থীর নাম:</span>
            <span className="flex-1 border-b border-black/70 h-3" />
          </div>
          <div className="w-[34%] flex items-end gap-1">
            <span className="font-semibold shrink-0">তারিখ:</span>
            <span className="flex-1 border-b border-black/70 h-3" />
          </div>
        </div>
      </div>

      {/* ── Local QR Code Box ───────────────────────────────────────────── */}
      <div
        style={{
          position: "absolute",
          left: pctX(spec.qrBox.xMm, pageW),
          top: pctY(spec.qrBox.yMm, pageH),
          width: pctX(spec.qrBox.sizeMm, pageW),
          height: pctY(spec.qrBox.sizeMm, pageH),
          padding: "1.2mm",
          backgroundColor: "#ffffff",
          border: "1px solid #94a3b8",
        }}
        className="flex flex-col items-center justify-center"
      >
        <QRCodeSVG
          value={qrString}
          level="M"
          marginSize={0}
          bgColor="#ffffff"
          fgColor="#000000"
          style={{ width: "100%", height: "100%", display: "block" }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          left: pctX(spec.qrBox.xMm, pageW),
          top: pctY(spec.qrBox.yMm + spec.qrBox.sizeMm + 0.6, pageH),
          width: pctX(spec.qrBox.sizeMm, pageW),
        }}
        className="text-center text-[7.5px] font-mono text-black/70 leading-none"
      >
        {effectivePaperId ? effectivePaperId.slice(0, 8) : "standalone"}
        {isMultiPage ? ` • P${spec.mcqSection.sheetPage}/${spec.mcqSection.totalSheetPages}` : ""}
      </div>

      {/* ── Roll / ID Grid ──────────────────────────────────────────────── */}
      {spec.rollSection.enabled && (
        <>
          <div
            style={{
              position: "absolute",
              left: pctX(spec.rollSection.box.xMm, pageW),
              top: pctY(spec.rollSection.box.yMm, pageH),
              width: pctX(spec.rollSection.box.widthMm, pageW),
              height: pctY(spec.rollSection.box.heightMm, pageH),
              border: "1.2px solid #000000",
              borderRadius: "4px",
            }}
          >
            <div className="text-center font-bold text-[12px] border-b border-black py-0.5 tracking-wide">
              রোল নম্বর (Roll / ID)
            </div>
          </div>

          {spec.rollSection.columns.map((col) => (
            <React.Fragment key={`roll-col-${col.digitIndex}`}>
              <div
                style={{
                  position: "absolute",
                  left: pctX(col.writeBox.xMm, pageW),
                  top: pctY(col.writeBox.yMm, pageH),
                  width: pctX(col.writeBox.widthMm, pageW),
                  height: pctY(col.writeBox.heightMm, pageH),
                  border: "1px solid #000000",
                }}
              />
              {col.bubbles.map((b) => (
                <OmrBubbleCircle
                  key={`roll-${col.digitIndex}-${b.valueIndex}`}
                  cxMm={b.cxMm}
                  cyMm={b.cyMm}
                  radiusMm={b.radiusMm}
                  pageW={pageW}
                  pageH={pageH}
                  borderPx={1.45}
                  fontSize="8px"
                  fontWeight={600}
                  label={b.label}
                />
              ))}
            </React.Fragment>
          ))}
        </>
      )}

      {/* ── Set Code Section ────────────────────────────────────────────── */}
      {spec.setCodeSection.enabled && (
        <>
          <div
            style={{
              position: "absolute",
              left: pctX(spec.setCodeSection.box.xMm, pageW),
              top: pctY(spec.setCodeSection.box.yMm, pageH),
              width: pctX(spec.setCodeSection.box.widthMm, pageW),
              height: pctY(spec.setCodeSection.box.heightMm, pageH),
              border: "1.2px solid #000000",
              borderRadius: "4px",
            }}
          >
            <div className="text-center font-bold text-[12px] border-b border-black py-0.5">
              সেট কোড (Set Code)
            </div>
          </div>

          {spec.setCodeSection.bubbles.map((b) => (
            <OmrBubbleCircle
              key={`set-${b.valueIndex}`}
              cxMm={b.cxMm}
              cyMm={b.cyMm}
              radiusMm={b.radiusMm}
              pageW={pageW}
              pageH={pageH}
              borderPx={1.65}
              fontSize="9.5px"
              fontWeight={600}
              label={b.label}
            />
          ))}
        </>
      )}

      {/* ── Filling Instructions Box ────────────────────────────────────── */}
      {(spec.rollSection.enabled || spec.setCodeSection.enabled) && (
        <div
          style={{
            position: "absolute",
            left: pctX(spec.instructionsBox.xMm, pageW),
            top: pctY(spec.instructionsBox.yMm, pageH),
            width: pctX(spec.instructionsBox.widthMm, pageW),
            height: pctY(spec.instructionsBox.heightMm, pageH),
            border: "1px solid #000000",
            borderRadius: "4px",
          }}
          className="px-2 py-1.5 flex flex-col justify-between text-[10.5px] leading-tight overflow-hidden"
        >
          <div>
            <div className="font-bold text-[11.5px] border-b border-black/40 pb-0.5 mb-1">
              বৃত্ত ভরাটের নিয়মাবলি
            </div>
            <ul className="space-y-0.5 text-black/85 list-disc pl-3">
              <li>কালো কালির বলপয়েন্ট কলম দিয়ে সম্পূর্ণ বৃত্ত ভরাট করো।</li>
              <li>প্রতিটি প্রশ্নের জন্য কেবল একটি বৃত্ত ভরাটযোগ্য।</li>
              <li>কাটাকাটি বা ফ্লুইড ব্যবহার করলে উত্তর বাতিল হবে।</li>
            </ul>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-black/20 text-[10px]">
            <span className="flex items-center gap-1 font-semibold">
              <span>সঠিক:</span>
              <span className="inline-block w-3 h-3 rounded-full bg-black border border-black" />
            </span>
            <span className="flex items-center gap-1 text-black/80">
              <span>ভুল:</span>
              <span className="inline-flex items-center justify-center w-3 h-3 rounded-full border border-black text-[7px]">
                ✓
              </span>
              <span className="inline-flex items-center justify-center w-3 h-3 rounded-full border border-black text-[7px]">
                ×
              </span>
              <span className="inline-flex items-center justify-center w-3 h-3 rounded-full border border-black overflow-hidden">
                <span className="w-1.5 h-3 bg-black mr-auto" />
              </span>
            </span>
          </div>
        </div>
      )}

      {/* ── Machine-Readable Divider Line ───────────────────────────────── */}
      <div
        style={{
          position: "absolute",
          left: pctX(spec.mcqSection.zone.xMm, pageW),
          top: pctY(spec.dividerYMm, pageH),
          width: pctX(spec.mcqSection.zone.widthMm, pageW),
          height: "2.5px",
          backgroundColor: "#000000",
        }}
      />

      {/* ── MCQ Section Heading ─────────────────────────────────────────── */}
      <div
        style={{
          position: "absolute",
          left: pctX(spec.mcqSection.zone.xMm, pageW),
          top: pctY(spec.mcqSection.zone.yMm + 0.5, pageH),
          width: pctX(spec.mcqSection.zone.widthMm, pageW),
        }}
        className="text-center font-bold text-[13px] leading-none"
      >
        সঠিক উত্তরের বৃত্তটি ভরাট করো
      </div>

      {/* ── Column & Row Timing Marks for Micro-Alignment ───────────────── */}
      {spec.mcqSection.timingMarks.map((tm) => (
        <React.Fragment key={`timing-col-${tm.columnIndex}`}>
          <div
            style={{
              position: "absolute",
              left: pctX(tm.topBar.xMm, pageW),
              top: pctY(tm.topBar.yMm, pageH),
              width: pctX(tm.topBar.widthMm, pageW),
              height: pctY(tm.topBar.heightMm, pageH),
              backgroundColor: "#000000",
            }}
          />
          {tm.rowTicks.map((tick, idx) => (
            <div
              key={`tick-${tm.columnIndex}-${idx}`}
              style={{
                position: "absolute",
                left: pctX(tick.xMm, pageW),
                top: pctY(tick.yMm, pageH),
                width: pctX(tick.widthMm, pageW),
                height: pctY(tick.heightMm, pageH),
                backgroundColor: "#000000",
              }}
            />
          ))}
        </React.Fragment>
      ))}

      {/* ── Calibrated MCQ Bubble Grid ──────────────────────────────────── */}
      {spec.mcqSection.questions.map((q) => (
        <React.Fragment key={`mcq-q-${q.questionNumber}`}>
          <div
            style={{
              position: "absolute",
              left: pctX(q.labelBox.xMm, pageW),
              top: pctY(q.labelBox.yMm, pageH),
              width: pctX(q.labelBox.widthMm, pageW),
              height: pctY(q.labelBox.heightMm, pageH),
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
              fontSize: spec.mcqSection.rowPitchMm < 6.8 ? "9px" : "10.5px",
              fontWeight: 700,
              lineHeight: 1,
            }}
          >
            {toBengaliDigits(q.questionNumber)}.
          </div>

          {q.bubbles.map((b) => (
            <OmrBubbleCircle
              key={`mcq-${q.questionNumber}-${b.valueIndex}`}
              cxMm={b.cxMm}
              cyMm={b.cyMm}
              radiusMm={b.radiusMm}
              pageW={pageW}
              pageH={pageH}
              borderPx={1.7}
              fontSize={spec.mcqSection.bubbleRadiusMm < 2.2 ? "8px" : "9.5px"}
              fontWeight={600}
              label={b.label}
            />
          ))}
        </React.Fragment>
      ))}

      {/* ── Footer App Branding (Respects showAppBranding setting) ──────── */}
      {showAppBranding && (
        <div
          style={{
            position: "absolute",
            left: "15%",
            right: "15%",
            bottom: "8px",
          }}
          className="text-center text-[10px] text-black/40 italic pointer-events-none select-none leading-none"
        >
          Generated via Shikhonary
        </div>
      )}
    </div>
  );
};
