"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { toast } from "@workspace/ui/components/sonner";
import { trpc } from "@/trpc/client";
import {
  useQuestionPapersList,
  useQuestionPaperStats,
  useGenerateAnswerPaper,
} from "../services/use-question-paper";
import { useDeleteQuestionPaperModalStore } from "../store/use-delete-question-paper-modal-store";
import { useRenameQuestionPaperModalStore } from "../store/use-rename-question-paper-modal-store";
import { usePublishQuestionPaperModalStore } from "../store/use-publish-question-paper-modal-store";
import { useSaveAsTemplateModalStore } from "../store/use-save-as-template-modal-store";
import { useQuestionPaperSearchParams } from "../hooks/use-question-paper-search-params";
import { DeleteQuestionPaperModal } from "./delete-question-paper-modal";
import { RenameQuestionPaperModal } from "./rename-question-paper-modal";
import { PublishQuestionPaperModal } from "./publish-question-paper-modal";
import { QuestionPaperListDownloader } from "./question-paper-list-downloader";
import type { QuestionPaperItem } from "./shared/paper-helpers";
import { DesktopPapersView } from "./desktop/desktop-papers-view";
import { MobilePapersView } from "./mobile/mobile-papers-view";

export function QuestionPaperManagementView() {
  const router = useRouter();
  const [
    {
      search: searchQuery,
      classId: selectedClassId,
      status: selectedStatus,
      sort: selectedSort,
      viewMode,
      page: currentPage,
      limit,
    },
    setSearchParams,
  ] = useQuestionPaperSearchParams();

  const openDeleteModal = useDeleteQuestionPaperModalStore(
    (state) => state.openModal
  );
  const openRenameModal = useRenameQuestionPaperModalStore(
    (state) => state.openModal
  );
  const openPublishModal = usePublishQuestionPaperModalStore(
    (state) => state.openModal
  );
  const openSaveAsTemplateModal = useSaveAsTemplateModalStore(
    (state) => state.openModal
  );

  const [activeMainTab, setActiveMainTab] = useState<"papers" | "templates">(
    "papers"
  );
  const generateAnswerMutation = useGenerateAnswerPaper();
  const [generatingAnswerId, setGeneratingAnswerId] = useState<string | null>(
    null
  );
  const [downloadingPaper, setDownloadingPaper] = useState<{
    id: string;
    title: string;
  } | null>(null);

  const handleGenerateAnswer = async (id: string, title: string) => {
    setGeneratingAnswerId(id);
    try {
      await generateAnswerMutation.mutateAsync({ id });
      toast.success(`"${title}"-এর উত্তরপত্র সফলভাবে তৈরি হয়েছে।`);
    } catch (err: any) {
      toast.error(err?.message || "উত্তরপত্র তৈরি করা যায়নি।");
    } finally {
      setGeneratingAnswerId(null);
    }
  };

  const { data: listData, isLoading, isError } = useQuestionPapersList({
    limit,
    page: currentPage,
    search: searchQuery || undefined,
    classId: selectedClassId === "All" ? undefined : selectedClassId,
    status: selectedStatus === "All" ? undefined : (selectedStatus as any),
    sort: selectedSort,
  });

  const { data: statsData, isLoading: isStatsLoading } =
    useQuestionPaperStats();

  const { data: classesData } = useQuery({
    ...trpc.academicClass.list.queryOptions({ limit: 100 }),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const classes = classesData?.academicClasses ?? [];

  const pagedItems = (listData?.papers as QuestionPaperItem[]) ?? [];
  const totalItems = listData?.totalItems ?? 0;
  const totalPages = Math.ceil(totalItems / limit) || 1;

  const totalPapers = statsData?.totalPapers ?? 0;
  const publishedPapers = statsData?.publishedPapers ?? 0;
  const templatePapers = statsData?.templatePapers ?? 0;
  const averageMarks = statsData?.averageMarks ?? 0;

  const sharedProps = {
    activeMainTab,
    onMainTabChange: setActiveMainTab,
    totalPapers,
    publishedPapers,
    templatePapers,
    averageMarks,
    isStatsLoading: isLoading || isStatsLoading,
    items: pagedItems,
    isLoading,
    isError,
    totalItems,
    totalPages,
    currentPage,
    limit,
    onPageChange: (page: number) => setSearchParams({ page }),
    onLimitChange: (newLimit: number) =>
      setSearchParams({ limit: newLimit, page: 1 }),
    searchQuery,
    onSearchChange: (search: string) => setSearchParams({ search, page: 1 }),
    selectedClassId,
    onClassChange: (classId: string) => setSearchParams({ classId, page: 1 }),
    selectedStatus,
    onStatusChange: (status: string) => setSearchParams({ status, page: 1 }),
    selectedSort,
    onSortChange: (sort: string) =>
      setSearchParams({ sort: sort as any, page: 1 }),
    classes,
    onEdit: (item: QuestionPaperItem) =>
      router.push(`/question-papers/${item.id}/edit`),
    onRename: (id: string, title: string) => openRenameModal(id, title),
    onPublish: (id: string, title: string) => openPublishModal(id, title),
    onSaveAsTemplate: (id: string, title: string) =>
      openSaveAsTemplateModal({
        paperId: id,
        initialTitle: `${title} - ব্লুপ্রিন্ট টেমপ্লেট`,
      }),
    onGenerateAnswer: handleGenerateAnswer,
    generatingAnswerId,
    onDownload: (id: string, title: string) =>
      setDownloadingPaper({ id, title }),
    downloadingId: downloadingPaper?.id ?? null,
    onDelete: (id: string, title: string) => openDeleteModal(id, title),
  };

  return (
    <>
      {/* Desktop — Editorial Paper Vault */}
      <div className="hidden md:block">
        <DesktopPapersView
          {...sharedProps}
          viewMode={viewMode}
          onViewModeChange={(mode) => setSearchParams({ viewMode: mode })}
        />
      </div>

      {/* Mobile — Purpose-built Compact Experience */}
      <div className="md:hidden">
        <MobilePapersView {...sharedProps} />
      </div>

      {/* Modals & Downloader */}
      <DeleteQuestionPaperModal />
      <RenameQuestionPaperModal />
      <PublishQuestionPaperModal />
      <QuestionPaperListDownloader
        paperId={downloadingPaper?.id ?? null}
        paperTitle={downloadingPaper?.title}
        onClose={() => setDownloadingPaper(null)}
      />
    </>
  );
}
