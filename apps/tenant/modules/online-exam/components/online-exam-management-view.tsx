"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { trpc } from "@/trpc/client";
import { toast } from "@workspace/ui/components/sonner";
import type { OnlineExamViewMode } from "./online-exam-filter-bar";
import { DesktopExamsView } from "./desktop/desktop-exams-view";
import { MobileExamsView } from "./mobile/mobile-exams-view";

export function OnlineExamManagementView() {
  const queryClient = useQueryClient();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedClassId, setSelectedClassId] = useState("All");
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [selectedSort, setSelectedSort] = useState("All");
  const [viewMode, setViewMode] = useState<OnlineExamViewMode>("table");
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const { data: subData } = useQuery({
    ...trpc.subscription.getMySubscription.queryOptions(),
    retry: false,
  });

  const { data: stats, isLoading: loadingStats } = useQuery(
    trpc.onlineExam.stats.queryOptions()
  );

  const { data: classesData } = useQuery({
    ...trpc.academicClass.list.queryOptions({ limit: 100 }),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const classes = classesData?.academicClasses ?? [];

  const {
    data: listData,
    isLoading: loadingList,
    isError,
  } = useQuery(
    trpc.onlineExam.list.queryOptions({
      status: selectedStatus === "All" ? undefined : (selectedStatus as any),
      classId: selectedClassId === "All" ? undefined : selectedClassId,
      search: searchQuery.trim() || undefined,
      sort: selectedSort === "All" ? undefined : (selectedSort as any),
      page: currentPage,
      limit,
    })
  );

  const publishMutation = useMutation(
    trpc.onlineExam.publish.mutationOptions({
      onSuccess: () => {
        toast.success("পরীক্ষাটি সফলভাবে প্রকাশ করা হয়েছে (চলমান)!");
        queryClient.invalidateQueries({ queryKey: [["onlineExam"]] });
      },
      onError: (err) => toast.error(err.message),
    })
  );

  const endMutation = useMutation(
    trpc.onlineExam.endEarly.mutationOptions({
      onSuccess: () => {
        toast.success(
          "পরীক্ষা সমাপ্ত হয়েছে এবং চলমান উত্তরসমূহ জমা নেওয়া হয়েছে।"
        );
        queryClient.invalidateQueries({ queryKey: [["onlineExam"]] });
      },
      onError: (err) => toast.error(err.message),
    })
  );

  const deleteMutation = useMutation(
    trpc.onlineExam.delete.mutationOptions({
      onSuccess: () => {
        toast.success("পরীক্ষাটি সফলভাবে ডিলিট করা হয়েছে।");
        queryClient.invalidateQueries({ queryKey: [["onlineExam"]] });
      },
      onError: (err) => toast.error(err.message),
    })
  );

  const copyExamLink = (examCode: string, passcode?: string | null) => {
    const slug = stats?.tenantSlug || "demo";
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/exam/${slug}/${examCode}`;
    const text = passcode ? `${url}\nপ্রবেশ কোড: ${passcode}` : url;
    navigator.clipboard.writeText(text);
    toast.success("শিক্ষার্থীদের পরীক্ষার লিংক কপি হয়েছে!");
  };

  const isMutating =
    publishMutation.isPending ||
    endMutation.isPending ||
    deleteMutation.isPending;

  const items = listData?.items ?? [];
  const totalItems = listData?.total ?? 0;
  const totalPages =
    listData?.totalPages ?? Math.max(1, Math.ceil(totalItems / limit));

  const sharedProps = {
    creditBalance: subData?.quotas?.credits?.balance,
    total: stats?.total ?? 0,
    live: stats?.live ?? 0,
    draftAndScheduled: (stats?.draft ?? 0) + (stats?.scheduled ?? 0),
    totalAttempts: stats?.totalAttempts ?? 0,
    isStatsLoading: loadingStats || loadingList,
    items,
    isLoading: loadingList,
    isError,
    totalItems,
    totalPages,
    currentPage,
    limit,
    onPageChange: setCurrentPage,
    onLimitChange: (newLimit: number) => {
      setLimit(newLimit);
      setCurrentPage(1);
    },
    searchQuery,
    onSearchChange: (val: string) => {
      setSearchQuery(val);
      setCurrentPage(1);
    },
    selectedClassId,
    onClassChange: (val: string) => {
      setSelectedClassId(val);
      setCurrentPage(1);
    },
    selectedStatus,
    onStatusChange: (val: string) => {
      setSelectedStatus(val);
      setCurrentPage(1);
    },
    selectedSort,
    onSortChange: (val: string) => {
      setSelectedSort(val);
      setCurrentPage(1);
    },
    classes,
    onCopyLink: copyExamLink,
    onPublish: (id: string) => publishMutation.mutate({ id }),
    onEnd: (id: string) => endMutation.mutate({ id }),
    onDelete: (id: string) => deleteMutation.mutate({ id }),
    isMutating,
  };

  return (
    <>
      {/* Desktop — Live Exam Control Hub */}
      <div className="hidden md:block">
        <DesktopExamsView
          {...sharedProps}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onResetAll={() => {
            setSearchQuery("");
            setSelectedClassId("All");
            setSelectedStatus("All");
            setSelectedSort("All");
            setCurrentPage(1);
          }}
        />
      </div>

      {/* Mobile — Compact Thumb-First Experience */}
      <div className="md:hidden">
        <MobileExamsView {...sharedProps} />
      </div>
    </>
  );
}
