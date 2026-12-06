import { NextResponse } from "next/server";
import { TRPCError } from "@trpc/server";
import { auth } from "@workspace/auth/server";
import { createCaller, createTRPCContext } from "@workspace/api";
import {
  acquireConcurrencySlot,
  buildRateLimitHeaders,
  checkRateLimit,
  createRateLimitJsonResponse,
} from "@workspace/utils/rate-limit";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: Request) {
  let releaseConcurrency: (() => Promise<void>) | undefined;
  try {
    const session = await auth.api.getSession({ headers: req.headers });
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const burst = await checkRateLimit({
      scope: "omr:scan:burst",
      key: session.user.id,
      limit: 10,
      windowMs: 60_000,
    });
    if (!burst.allowed) {
      return createRateLimitJsonResponse(
        burst,
        `অনেক দ্রুত OMR স্ক্যান অনুরোধ পাঠানো হচ্ছে। অনুগ্রহ করে ${burst.retryAfterSec} সেকেন্ড পর আবার চেষ্টা করুন।`,
      );
    }

    const concurrency = await acquireConcurrencySlot({
      scope: "omr:scan:concurrent",
      key: session.user.id,
      limit: 2,
      ttlMs: 125_000,
    });
    releaseConcurrency = concurrency.release;
    if (!concurrency.acquired) {
      return NextResponse.json(
        {
          error:
            "আপনার পূর্ববর্তী OMR স্ক্যানগুলো এখনো প্রক্রিয়াধীন। অনুগ্রহ করে সেগুলো শেষ হওয়া পর্যন্ত অপেক্ষা করুন।",
          retryAfter: 10,
        },
        {
          status: 429,
          headers: {
            "Retry-After": "10",
            ...buildRateLimitHeaders(burst),
          },
        },
      );
    }

    const formData = await req.formData();
    const sessionId = String(formData.get("sessionId") || "").trim();
    const isQuickVerify =
      String(formData.get("quickVerify") || "") === "true" || !sessionId;
    const overridePaperIdRaw = formData.get("overridePaperId");
    const overridePaperId =
      typeof overridePaperIdRaw === "string" && overridePaperIdRaw.trim()
        ? overridePaperIdRaw.trim()
        : undefined;
    const replaceScanIdRaw = formData.get("replaceScanId");
    const replaceScanId =
      typeof replaceScanIdRaw === "string" && replaceScanIdRaw.trim()
        ? replaceScanIdRaw.trim()
        : undefined;
    const manualCornersJson = formData.get("manualCornersJson");

    const files = formData
      .getAll("files")
      .filter((item): item is File => item instanceof File && item.size > 0);

    if (files.length === 0) {
      return NextResponse.json(
        { error: "অনুগ্রহ করে অন্তত একটি OMR ছবি বা PDF যোগ করুন।" },
        { status: 400 },
      );
    }

    const trpcContext = await createTRPCContext({ headers: req.headers });
    const caller = createCaller(trpcContext);

    const engineForm = new FormData();
    for (const file of files) {
      engineForm.append("files", file, file.name || "sheet.jpg");
    }
    engineForm.append("include_preview", "true");

    if (isQuickVerify) {
      const quotaRes = await caller.omr.checkQuickScanQuota({
        requestedPages: files.length,
        overridePaperId,
      });
      if (quotaRes.paperLayout) {
        const pageMcqCount =
          quotaRes.paperLayout.totalQuestions > 50
            ? Math.ceil(quotaRes.paperLayout.totalQuestions / 2)
            : quotaRes.paperLayout.totalQuestions;
        engineForm.append("override_mcq_count", String(pageMcqCount));
        engineForm.append("override_columns", String(quotaRes.paperLayout.columns));
        engineForm.append("override_roll", String(quotaRes.paperLayout.hasRollNumber));
        engineForm.append("override_set_code", String(quotaRes.paperLayout.hasSetCode));
      }
    } else {
      const sessionMeta = await caller.omr.prepareScanBatch({
        sessionId,
        requestedPages: files.length,
        isReplace: Boolean(replaceScanId),
      });
      const pageMcqCount =
        sessionMeta.totalQuestions > 50
          ? Math.ceil(sessionMeta.totalQuestions / 2)
          : sessionMeta.totalQuestions;
      engineForm.append("override_mcq_count", String(pageMcqCount));
      engineForm.append("override_columns", String(sessionMeta.columns));
      engineForm.append("override_roll", String(sessionMeta.hasRollNumber));
      engineForm.append("override_set_code", String(sessionMeta.hasSetCode));
    }

    if (typeof manualCornersJson === "string" && manualCornersJson.trim()) {
      engineForm.append("manual_corners_json", manualCornersJson.trim());
    }

    const engineUrl = (
      process.env.OMR_ENGINE_URL || "http://127.0.0.1:8000"
    ).replace(/\/+$/, "");
    const engineKey = process.env.OMR_ENGINE_API_KEY || "";

    const engineRes = await fetch(`${engineUrl}/v1/scan-batch`, {
      method: "POST",
      headers: engineKey ? { "X-OMR-Engine-Key": engineKey } : undefined,
      body: engineForm,
      signal: AbortSignal.timeout(110_000),
    });

    if (!engineRes.ok) {
      const errText = await engineRes.text().catch(() => "Unknown engine error");
      return NextResponse.json(
        { error: `OMR engine error (${engineRes.status}): ${errText}` },
        { status: 502 },
      );
    }

    const enginePayload = (await engineRes.json()) as {
      totalPages: number;
      succeededPages: number;
      failedPages: number;
      results: any[];
    };

    if (isQuickVerify) {
      const quickRes = await caller.omr.recordQuickVerifyBatch({
        engineResults: enginePayload.results,
        overridePaperId,
      });

      if (quickRes.requiresPaperSelection) {
        return NextResponse.json({
          quickVerify: true,
          requiresPublish: false,
          requiresPaperSelection: true,
          selectionReason: quickRes.selectionReason,
          pendingEngineResults: enginePayload.results,
          totalPages: enginePayload.totalPages,
          succeededPages: enginePayload.succeededPages,
          failedPages: enginePayload.failedPages,
        });
      }

      if (quickRes.requiresPublish) {
        return NextResponse.json({
          quickVerify: true,
          requiresPublish: true,
          requiresPaperSelection: false,
          unpublishedPapers: quickRes.unpublishedPapers,
          pendingEngineResults: enginePayload.results,
          totalPages: enginePayload.totalPages,
          succeededPages: enginePayload.succeededPages,
          failedPages: enginePayload.failedPages,
        });
      }

      return NextResponse.json({
        quickVerify: true,
        requiresPublish: false,
        requiresPaperSelection: false,
        primarySessionId: quickRes.primarySessionId,
        primarySessionTitle: quickRes.primarySessionTitle,
        totalPages: enginePayload.totalPages,
        succeededPages: enginePayload.succeededPages,
        failedPages: enginePayload.failedPages,
        records: quickRes.records,
        quickCards: quickRes.quickCards,
        creditsCharged: quickRes.creditsCharged,
        remainingCreditBalance: quickRes.remainingCreditBalance,
      });
    }

    const batchRes = await caller.omr.recordScanBatch({
      sessionId,
      replaceScanId,
      engineResults: enginePayload.results,
    });

    return NextResponse.json({
      quickVerify: false,
      totalPages: enginePayload.totalPages,
      succeededPages: enginePayload.succeededPages,
      failedPages: enginePayload.failedPages,
      records: batchRes.records,
      creditsCharged: batchRes.creditsCharged,
      remainingCreditBalance: batchRes.remainingCreditBalance,
    });
  } catch (err: any) {
    if (err instanceof TRPCError) {
      const status =
        err.code === "UNAUTHORIZED"
          ? 401
          : err.code === "FORBIDDEN"
            ? 403
            : err.code === "NOT_FOUND"
              ? 404
              : 400;
      return NextResponse.json({ error: err.message }, { status });
    }

    const isConnError =
      err?.cause?.code === "ECONNREFUSED" ||
      String(err?.message || "").includes("fetch failed");
    if (isConnError) {
      return NextResponse.json(
        {
          error:
            "OMR Python engine is currently unreachable. Ensure OMR_ENGINE_URL is running.",
        },
        { status: 502 },
      );
    }

    console.error("[/api/omr/scan] Error:", err);
    return NextResponse.json(
      { error: err?.message || "Failed to process OMR batch." },
      { status: 500 },
    );
  } finally {
    await releaseConcurrency?.();
  }
}
