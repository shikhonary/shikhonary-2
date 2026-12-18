"use client";

import React, { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { trpc } from "@/trpc/client";
import {
  useQuestionPaperById,
  useQuestionPaperDistributionStatuses,
  useAvailableQuestions,
  useRandomAvailableQuestions,
  useBulkAssignQuestions,
  useAddAlternativeQuestion,
  useReplaceQuestion,
} from "@/modules/question-paper/services/use-question-paper";
import { useBuilderStore } from "../../store/use-builder-store";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Badge } from "@workspace/ui/components/badge";
import { toast } from "@workspace/ui/components/sonner";
import { cn } from "@workspace/ui/lib/utils";
import {
  PageHeaderSkeleton,
  FilterToolbarSkeleton,
  CardGridSkeleton,
} from "@/components/skeletons/benchmark-skeletons";
import { QUESTION_TYPES, QUESTION_TYPE_CODES, QUESTION_TYPE_MAP, normalizeQuestionTypeName, getQuestionTypePolicy, isSingleQuestionType, resolvePaperSlots, MCQ_TYPE_OPTIONS, type QuestionTypeCode } from "@workspace/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@workspace/ui/components/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet";
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Loader2,
  Save,
  Search,
  CheckCircle2,
  SlidersHorizontal,
  RotateCcw,
  X,
  Split,
  Shuffle,
  Bookmark,
  BookOpen,
  Tag,
  FileText,
  ArrowUpDown,
  Check,
  ArrowLeftRight,
  HelpCircle,
  Lock,
  PlusCircle,
  Sparkles,
  Filter,
} from "lucide-react";
import Link from "next/link";
import { RenderMath } from "@workspace/ui/components/render-math";
import { QuestionGrid } from "../components/distribution-picker/question-grid";
import { PickerStudioHeader } from "../components/distribution-picker/picker-studio-header";
import { PickerFilterControls } from "../components/distribution-picker/picker-filter-controls";
import { PickerSelectionDock } from "../components/distribution-picker/picker-selection-dock";
import { QuickCreateQuestionModal } from "../components/modals/quick-create-question-modal";
import { useBookmarkedQuestionsStore } from "@/modules/question-bank/store/use-bookmarked-questions-store";

const toBengaliDigits = (num: number | string): string => {
  const bengaliDigits = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];
  return num
    .toString()
    .split("")
    .map((digit) => (/\d/.test(digit) ? bengaliDigits[parseInt(digit)] : digit))
    .join("");
};

function dispatchBulkAssignForCategory(
  bulkAssign: (payload: any) => Promise<any>,
  payloadBase: {
    questionPaperId: string;
    distributionId: string;
    sectionId?: string;
    subSectionId?: string;
  },
  category: string,
  selectedIds: string[],
  selectedSubQuestionIdsMap: Record<string, string[]>
) {
  if (category === "SA") return bulkAssign({ ...payloadBase, shortAnswerIds: selectedIds });
  if (category === "CQ") return bulkAssign({ ...payloadBase, cqIds: selectedIds });
  if (category === "CS") return bulkAssign({ ...payloadBase, csIds: selectedIds });
  if (category === "PBQ") return bulkAssign({ ...payloadBase, pbqIds: selectedIds });
  if (category === "PARAGRAPH") return bulkAssign({ ...payloadBase, paragraphIds: selectedIds });
  if (category === "ESSENCE") return bulkAssign({ ...payloadBase, essenceIds: selectedIds });
  if (category === "POEM_ESSENCE") return bulkAssign({ ...payloadBase, poemEssenceIds: selectedIds });
  if (category === "FORM_FILLUP" || category === "FORM_FILLING") return bulkAssign({ ...payloadBase, formFillupIds: selectedIds });
  if (category === "PROSE_ESSENCE") return bulkAssign({ ...payloadBase, proseEssenceIds: selectedIds });
  if (category === "POEM") return bulkAssign({ ...payloadBase, poemIds: selectedIds });
  if (category === "SUMMARY") return bulkAssign({ ...payloadBase, summaryIds: selectedIds });
  if (category === "AMPLIFICATION" || category === "THOUGHT_EXPANSION") return bulkAssign({ ...payloadBase, thoughtExpansionIds: selectedIds });
  if (category === "LETTER") return bulkAssign({ ...payloadBase, letterIds: selectedIds });
  if (category === "APPLICATION") return bulkAssign({ ...payloadBase, applicationIds: selectedIds });
  if (category === "MATH_QUESTION") return bulkAssign({ ...payloadBase, mathQuestionIds: selectedIds });
  if (category === "GRAMMAR_QUESTION") return bulkAssign({ ...payloadBase, grammarQuestionIds: selectedIds });
  if (category === "SEEN_COMPREHENSION_1" || category === "SEEN_COMPREHENSION_2") {
    return bulkAssign({
      ...payloadBase,
      seenComprehensionItems: selectedIds.map((id) => ({
        id,
        selectedSubQuestionIds: selectedSubQuestionIdsMap[id] || [],
      })),
    });
  }
  if (category === "UNSEEN_COMPREHENSION") {
    return bulkAssign({
      ...payloadBase,
      unseenComprehensionItems: selectedIds.map((id) => ({
        id,
        selectedSubQuestionIds: selectedSubQuestionIdsMap[id] || [],
      })),
    });
  }
  if (category === "ESSAY") return bulkAssign({ ...payloadBase, essayIds: selectedIds });
  if (category === "NEWS_REPORT") return bulkAssign({ ...payloadBase, newsReportIds: selectedIds });
  if (category === "PARTS_OF_SPEECH") return bulkAssign({ ...payloadBase, partsOfSpeechIds: selectedIds });
  if (category === "RIGHT_FORM_OF_VERBS") return bulkAssign({ ...payloadBase, rightFormOfVerbIds: selectedIds });
  if (category === "CHANGING_SENTENCES") return bulkAssign({ ...payloadBase, changingSentenceIds: selectedIds });
  if (category === "PUNCTUATION") return bulkAssign({ ...payloadBase, punctuationIds: selectedIds });
  if (category === "SHORT_COMPOSITION") return bulkAssign({ ...payloadBase, shortCompositionIds: selectedIds });
  if (category === "DESCRIPTIVE_QUESTION") return bulkAssign({ ...payloadBase, descriptiveQuestionIds: selectedIds });
  if (category === "SHORT_QUESTION") return bulkAssign({ ...payloadBase, shortQuestionIds: selectedIds });
  if (category === "SHUDDHO_ASHUDDHO") return bulkAssign({ ...payloadBase, shuddhoAshuddhoIds: selectedIds });
  if (category === "DAN_BAM_MILKORON") return bulkAssign({ ...payloadBase, danBamMilkoronIds: selectedIds });
  if (category === "REARRANGE") return bulkAssign({ ...payloadBase, rearrangeIds: selectedIds });
  if (category === "WORD_MEANING") return bulkAssign({ ...payloadBase, wordMeaningIds: selectedIds });
  if (category === "MAKE_SENTENCE") return bulkAssign({ ...payloadBase, makeSentenceIds: selectedIds });
  if (category === "MAKE_QUESTION") return bulkAssign({ ...payloadBase, makeQuestionIds: selectedIds });
  if (category === "OPPOSITE_WORD") return bulkAssign({ ...payloadBase, oppositeWordIds: selectedIds });
  if (category === "GENDER_CHANGE") return bulkAssign({ ...payloadBase, genderChangeIds: selectedIds });
  if (category === "JUKTOBORNO") return bulkAssign({ ...payloadBase, juktobornoIds: selectedIds });
  if (category === "EK_KOTHAY_PROKASH") return bulkAssign({ ...payloadBase, ekKothayProkashIds: selectedIds });
  if (category === "SYNONYM") return bulkAssign({ ...payloadBase, synonymIds: selectedIds });
  if (category === "SADHU_TO_CHOLITO") return bulkAssign({ ...payloadBase, sadhuToCholitoIds: selectedIds });
  if (category === "POD_NIRNOY") return bulkAssign({ ...payloadBase, podNirnoyIds: selectedIds });
  if (category === "VERB_TENSE") return bulkAssign({ ...payloadBase, verbTenseIds: selectedIds });
  if (category === "NUMBER_IN_WORDS") return bulkAssign({ ...payloadBase, numberInWordsIds: selectedIds });
  if (category === "TAG_QUESTION") return bulkAssign({ ...payloadBase, tagQuestionIds: selectedIds });
  if (category === "SUFFIX_PREFIX") return bulkAssign({ ...payloadBase, suffixPrefixIds: selectedIds });
  if (category === "APPROPRIATE_PREPOSITION") return bulkAssign({ ...payloadBase, appropriatePrepositionIds: selectedIds });
  if (category === "CONNECTOR") return bulkAssign({ ...payloadBase, connectorIds: selectedIds });
  if (category === "EMAIL") return bulkAssign({ ...payloadBase, emailIds: selectedIds });
  if (category === "FILL_IN_THE_BLANKS_WITH_CLUES") return bulkAssign({ ...payloadBase, fillInTheBlanksWithCluesIds: selectedIds });
  if (category === "FILL_IN_THE_BLANKS_WITHOUT_CLUES") return bulkAssign({ ...payloadBase, fillInTheBlanksWithoutCluesIds: selectedIds });
  if (category === "SUBSTITUTION_TABLE") return bulkAssign({ ...payloadBase, substitutionTableIds: selectedIds });
  if (category === "POEM_QUESTION") return bulkAssign({ ...payloadBase, poemQuestionIds: selectedIds });
  if (category === "STORY_QUESTION") return bulkAssign({ ...payloadBase, storyQuestionIds: selectedIds });
  if (category === "STORY") return bulkAssign({ ...payloadBase, storyIds: selectedIds });
  if (category === "DIALOGUE") return bulkAssign({ ...payloadBase, dialogueIds: selectedIds });
  return bulkAssign({ ...payloadBase, mcqIds: selectedIds });
}

interface Props {
  paperId: string;
  distributionId: string;
}

export const DistributionPickerView: React.FC<Props> = ({ paperId, distributionId }) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlSectionId = searchParams.get("sectionId") || undefined;
  const urlSubSectionId = searchParams.get("subSectionId") || undefined;
  const urlQuestionTypeIdParam = searchParams.get("questionTypeId") || undefined;
  const urlLimitParam = searchParams.get("limit");
  const urlLimit = urlLimitParam ? parseInt(urlLimitParam, 10) : undefined;

  const isAlternativeMode = searchParams.get("mode") === "alternative" || Boolean(searchParams.get("parentQuestionId"));
  const parentQuestionId = searchParams.get("parentQuestionId") || undefined;
  const orLabel = searchParams.get("orLabel") || "অথবা";
  const primaryMarksParam = searchParams.get("primaryMarks");
  const masterNumberParam = searchParams.get("masterNumber");

  const isExchangeMode = searchParams.get("mode") === "exchange";
  const questionPaperQuestionId = searchParams.get("questionPaperQuestionId") || undefined;
  const currentQuestionId = searchParams.get("currentQuestionId") || undefined;

  const { data: paperQuery, isLoading: paperLoading } = useQuestionPaperById(paperId);
  const isPublished = paperQuery?.status === "Published";
  const { data: statuses, isLoading: statusesLoading } = useQuestionPaperDistributionStatuses(paperId);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedSubQuestionIdsMap, setSelectedSubQuestionIdsMap] = useState<Record<string, string[]>>({});
  const [pinnedRandomItems, setPinnedRandomItems] = useState<any[]>([]);
  const [isSavingDrafts, setIsSavingDrafts] = useState(false);

  const pickerDrafts = useBuilderStore((state) => state.pickerDrafts);
  const setPickerDraft = useBuilderStore((state) => state.setPickerDraft);
  const clearPaperPickerDrafts = useBuilderStore((state) => state.clearPaperPickerDrafts);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const [isCustomQuestionModalOpen, setIsCustomQuestionModalOpen] = useState(false);

  // 500ms Debounce to give ample time while typing phrases before fetching
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  // Global Keyboard Shortcut: Ctrl+K or / to quickly focus search
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (e.key === "/" && document.activeElement !== searchInputRef.current) {
        const target = e.target as HTMLElement;
        if (target.tagName !== "INPUT" && target.tagName !== "TEXTAREA" && !target.isContentEditable) {
          e.preventDefault();
          searchInputRef.current?.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const [selectedChapterId, setSelectedChapterId] = useState<string>("All");
  const [selectedBoard, setSelectedBoard] = useState<string>("All");
  const [selectedSource, setSelectedSource] = useState<string>("All");
  const [selectedSort, setSelectedSort] = useState<"newest" | "oldest">("newest");
  const [selectedMcqType, setSelectedMcqType] = useState<string>("All");
  const [ownershipFilter, setOwnershipFilter] = useState<"ALL" | "OWN" | "GLOBAL">("ALL");
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(20);
  const [onlyBookmarked, setOnlyBookmarked] = useState<boolean>(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState<boolean>(false);

  const bookmarks = useBookmarkedQuestionsStore((s) => s.bookmarks);

  const { mutateAsync: fetchRandomQuestions, isPending: isRandomSelecting } = useRandomAvailableQuestions();
  const { mutateAsync: bulkAssign, isPending: isAssigning } = useBulkAssignQuestions();
  const { mutateAsync: addAlternative, isPending: isAddingAlternative } = useAddAlternativeQuestion();
  const { mutateAsync: replaceQuestion, isPending: isReplacing } = useReplaceQuestion();

  const distStatus =
    statuses?.find((s: any) => s.distributionId === distributionId) ||
    ((isAlternativeMode || isExchangeMode) && statuses && statuses.length > 0 ? statuses[0] : null);
  const isPairedFlow = searchParams.get("pairedFlow") === "true";

  const bookmarkedIds = React.useMemo(() => {
    return Object.values(bookmarks)
      .filter((b) => b.subjectId === distStatus?.subjectId)
      .map((b) => b.id);
  }, [bookmarks, distStatus?.subjectId]);

  const handleToggleSubQuestion = (passageId: string, subQuestionId: string, allSubIds: string[]) => {
    setSelectedSubQuestionIdsMap((prev) => {
      const isCardSelected = selectedIds.includes(passageId);
      const currentList = isCardSelected
        ? (prev[passageId] !== undefined ? prev[passageId] : allSubIds)
        : [];
      const exists = currentList.includes(subQuestionId);
      const updated = exists ? currentList.filter((id) => id !== subQuestionId) : [...currentList, subQuestionId];

      if (updated.length === 0) {
        setSelectedIds((prevIds) => prevIds.filter((id) => id !== passageId));
        const nextMap = { ...prev };
        delete nextMap[passageId];
        return nextMap;
      }

      setSelectedIds((prevIds) => (prevIds.includes(passageId) ? prevIds : [...prevIds, passageId]));
      return { ...prev, [passageId]: updated };
    });
  };

  const handleSetSubQuestions = (passageId: string, nextSubIds: string[]) => {
    setSelectedSubQuestionIdsMap((prev) => {
      if (nextSubIds.length === 0) {
        setSelectedIds((prevIds) => prevIds.filter((id) => id !== passageId));
        const nextMap = { ...prev };
        delete nextMap[passageId];
        return nextMap;
      }

      setSelectedIds((prevIds) => (prevIds.includes(passageId) ? prevIds : [...prevIds, passageId]));
      return { ...prev, [passageId]: nextSubIds };
    });
  };

  const handleSelectGroup = (passageId: string, groupSubIds: string[], allSubIds: string[]) => {
    setSelectedSubQuestionIdsMap((prev) => {
      const isCardSelected = selectedIds.includes(passageId);
      const currentList = isCardSelected
        ? (prev[passageId] !== undefined ? prev[passageId] : allSubIds)
        : [];

      const isAllGroupSelected =
        groupSubIds.length > 0 && groupSubIds.every((id) => currentList.includes(id));

      let updated: string[];
      if (isAllGroupSelected) {
        // Toggle OFF: remove this group's IDs
        updated = currentList.filter((id) => !groupSubIds.includes(id));
      } else {
        // Toggle ON: add missing group IDs
        const toAdd = groupSubIds.filter((id) => !currentList.includes(id));
        updated = [...currentList, ...toAdd];
      }

      if (updated.length === 0) {
        setSelectedIds((prevIds) => prevIds.filter((id) => id !== passageId));
        const nextMap = { ...prev };
        delete nextMap[passageId];
        return nextMap;
      }

      setSelectedIds((prevIds) => (prevIds.includes(passageId) ? prevIds : [...prevIds, passageId]));
      return { ...prev, [passageId]: updated };
    });
  };

  const urlCategoryParam = (searchParams.get("category") || searchParams.get("type") || "").trim();
  const distCode = distStatus?.questionType?.code;
  const distTypeName = distStatus?.questionTypeNameBn || distStatus?.questionTypeName || distStatus?.questionType?.nameEn || distStatus?.questionType?.nameBn || distStatus?.questionTypeLabel || "";
  
  // Prioritize distribution's actual questionTypeName over urlCategoryParam (especially if url is default MCQ)
  const rawName = (urlCategoryParam && urlCategoryParam !== "MCQ")
    ? urlCategoryParam 
    : (distTypeName || urlCategoryParam);

  const normalized = 
    normalizeQuestionTypeName(distTypeName) || 
    normalizeQuestionTypeName(rawName) || 
    normalizeQuestionTypeName(distStatus?.questionType?.nameEn) || 
    normalizeQuestionTypeName(distStatus?.questionType?.nameBn);

  let category: QuestionTypeCode = QUESTION_TYPE_CODES.MCQ;
  if ((isAlternativeMode || isExchangeMode) && urlCategoryParam) {
    category = urlCategoryParam as QuestionTypeCode;
  } else if (normalized && QUESTION_TYPE_MAP[normalized]?.code) {
    category = QUESTION_TYPE_MAP[normalized].code as QuestionTypeCode;
  } else if (distCode && Object.values(QUESTION_TYPE_CODES).includes(distCode.toUpperCase() as QuestionTypeCode)) {
    category = distCode.toUpperCase() as QuestionTypeCode;
  } else {
    // Robust text fallback from distribution questionTypeName
    const lowerName = distTypeName.toLowerCase();
    if (lowerName.includes("poem question") || lowerName.includes("poem_question") || lowerName.includes("from poems") || lowerName.includes("from the poems") || lowerName.includes("কবিতার প্রশ্ন") || lowerName.includes("কবিতা প্রশ্ন")) {
      category = QUESTION_TYPE_CODES.POEM_QUESTION;
    } else if (lowerName.includes("story question") || lowerName.includes("story_question") || lowerName.includes("from stories") || lowerName.includes("from the stories") || lowerName.includes("গল্পের প্রশ্ন") || lowerName.includes("গল্প প্রশ্ন")) {
      category = QUESTION_TYPE_CODES.STORY_QUESTION;
    } else if (lowerName.includes("completing story") || lowerName.includes("completing_story") || lowerName.includes("story writing") || lowerName.includes("story") || lowerName.includes("গল্প লিখন") || lowerName.includes("অসমাপ্ত গল্প") || lowerName.includes("গল্প")) {
      category = QUESTION_TYPE_CODES.STORY;
    } else if (lowerName.includes("dialogue") || lowerName.includes("dialog") || lowerName.includes("সংলাপ") || lowerName.includes("ডায়ালগ") || lowerName.includes("ডায়ালগ")) {
      category = QUESTION_TYPE_CODES.DIALOGUE;
    } else if (lowerName.includes("unseen comprehension") || lowerName.includes("unseen_comprehension") || lowerName.includes("unseen passage") || lowerName.includes("অপঠিত অনুচ্ছেদ") || lowerName.includes("আনসিন") || lowerName.includes("আনসীন")) {
      category = QUESTION_TYPE_CODES.UNSEEN_COMPREHENSION;
    } else if (lowerName.includes("seen comprehension 2") || lowerName.includes("seen_comprehension_2") || lowerName.includes("seen 2") || lowerName.includes("সীন কম্প্রিহেনশন ২") || lowerName.includes("সীন ২")) {
      category = QUESTION_TYPE_CODES.SEEN_COMPREHENSION_2;
    } else if (lowerName.includes("seen comprehension") || lowerName.includes("seen_comprehension") || lowerName.includes("seen 1") || lowerName.includes("সীন কম্প্রিহেনশন") || lowerName.includes("সীন ১") || lowerName.includes("সীন")) {
      category = QUESTION_TYPE_CODES.SEEN_COMPREHENSION_1;
    } else if (lowerName.includes("form fillup") || lowerName.includes("form filling") || lowerName.includes("form fill up") || lowerName.includes("ফরম পূরণ") || lowerName.includes("ফরমপুরণ")) {
      category = QUESTION_TYPE_CODES.FORM_FILLUP;
    } else if (lowerName.includes("poem essence") || lowerName.includes("poem_essence") || lowerName.includes("কবিতার মূলভাব")) {
      category = QUESTION_TYPE_CODES.POEM_ESSENCE;
    } else if (lowerName.includes("prose essence") || lowerName.includes("prose_essence") || lowerName.includes("গদ্য অনুচ্ছেদের মূলভাব") || lowerName.includes("গদ্যের মূলভাব")) {
      category = QUESTION_TYPE_CODES.PROSE_ESSENCE;
    } else if (lowerName.includes("substitution table") || lowerName.includes("সাবস্টিটিউশন টেবিল")) {
      category = QUESTION_TYPE_CODES.SUBSTITUTION_TABLE;
    } else if (lowerName.includes("changing sentence") || lowerName.includes("changing sentences") || lowerName.includes("transformation of sentence") || lowerName.includes("change the sentence") || lowerName.includes("directed in bracket") || lowerName.includes("বাক্য রূপান্তর") || lowerName.includes("বাক্য পরিবর্তন")) {
      category = QUESTION_TYPE_CODES.CHANGING_SENTENCES;
    } else if (lowerName.includes("tag question") || lowerName.includes("ট্যাগ কোয়েশ্চন") || lowerName.includes("ট্যাগ কোয়েশ্চন")) {
      category = QUESTION_TYPE_CODES.TAG_QUESTION;
    } else if (lowerName.includes("suffix") || lowerName.includes("prefix") || lowerName.includes("সাফিক্স") || lowerName.includes("প্রিফিক্স")) {
      category = QUESTION_TYPE_CODES.SUFFIX_PREFIX;
    } else if (lowerName.includes("preposition") || lowerName.includes("প্রিপজিশন")) {
      category = QUESTION_TYPE_CODES.APPROPRIATE_PREPOSITION;
    } else if (lowerName.includes("connector") || lowerName.includes("কানেক্টর") || lowerName.includes("বাক্য সংযোজক")) {
      category = QUESTION_TYPE_CODES.CONNECTOR;
    } else if (lowerName.includes("right form") || lowerName.includes("verbs in brackets") || lowerName.includes("correct form of verb") || lowerName.includes("ভার্ব")) {
      category = QUESTION_TYPE_CODES.RIGHT_FORM_OF_VERBS;
    } else if (lowerName.includes("without clues") || lowerName.includes("without clue") || lowerName.includes("ক্লু ছাড়া") || lowerName.includes("ক্লু ছাড়া") || lowerName.includes("ক্লু ব্যতিরেকে") || lowerName.includes("cloze test without")) {
      category = QUESTION_TYPE_CODES.FILL_IN_THE_BLANKS_WITHOUT_CLUES;
    } else if (lowerName.includes("fill in the blanks") || lowerName.includes("with clues") || lowerName.includes("words from the box") || lowerName.includes("from the box") || lowerName.includes("cloze test") || lowerName.includes("ক্লুসহ")) {
      category = QUESTION_TYPE_CODES.FILL_IN_THE_BLANKS_WITH_CLUES;
    } else if (lowerName.includes("parts of speech") || lowerName.includes("part of speech") || lowerName.includes("পদ প্রকরণ")) {
      category = QUESTION_TYPE_CODES.PARTS_OF_SPEECH;
    } else if (lowerName.includes("punctuation") || lowerName.includes("capitalization") || lowerName.includes("বিরাম চিহ্ন") || lowerName.includes("যতিচিহ্ন")) {
      category = QUESTION_TYPE_CODES.PUNCTUATION;
    } else if (lowerName.includes("pbq") || lowerName.includes("passage") || lowerName.includes("অনুচ্ছেদভিত্তিক") || lowerName.includes("বোধ পরীক্ষণ")) {
      category = QUESTION_TYPE_CODES.PBQ;
    } else if (lowerName.includes("email") || lowerName.includes("e-mail") || lowerName.includes("ইমেইল") || lowerName.includes("ই-মেইল")) {
      category = QUESTION_TYPE_CODES.EMAIL;
    } else if (lowerName.includes("application") || lowerName.includes("আবেদন") || lowerName.includes("দরখাস্ত")) {
      category = QUESTION_TYPE_CODES.APPLICATION;
    } else if (lowerName.includes("letter") || lowerName.includes("চিঠি") || lowerName.includes("পত্র")) {
      category = QUESTION_TYPE_CODES.LETTER;
    } else if (lowerName.includes("creative") || lowerName.includes("সৃজনশীল") || lowerName.includes("cq")) {
      category = QUESTION_TYPE_CODES.CQ;
    } else if (lowerName.includes("opposite word") || lowerName.includes("opposite_word") || lowerName.includes("বিপরীত শব্দ") || lowerName.includes("বিপরীত")) {
      category = QUESTION_TYPE_CODES.OPPOSITE_WORD;
    } else if (lowerName.includes("gender change") || lowerName.includes("gender_change") || lowerName.includes("লিঙ্গ পরিবর্তন") || lowerName.includes("লিঙ্গান্তর") || lowerName.includes("লিঙ্গ")) {
      category = QUESTION_TYPE_CODES.GENDER_CHANGE;
    } else if (lowerName.includes("juktoborno") || lowerName.includes("যুক্তবর্ণ")) {
      category = QUESTION_TYPE_CODES.JUKTOBORNO;
    } else if (lowerName.includes("ek kothay") || lowerName.includes("ek kothai") || lowerName.includes("এক কথায়") || lowerName.includes("এক কথায়")) {
      category = QUESTION_TYPE_CODES.EK_KOTHAY_PROKASH;
    } else if (lowerName.includes("synonym") || lowerName.includes("সমার্থক শব্দ") || lowerName.includes("প্রতিশব্দ") || lowerName.includes("সমার্থক")) {
      category = QUESTION_TYPE_CODES.SYNONYM;
    } else if (lowerName.includes("sadhu to cholito") || lowerName.includes("sadhu") || lowerName.includes("সাধু") || lowerName.includes("চলিত")) {
      category = QUESTION_TYPE_CODES.SADHU_TO_CHOLITO;
    } else if (lowerName.includes("pod nirnoy") || lowerName.includes("pod_nirnoy") || lowerName.includes("পদ নির্ণয়") || lowerName.includes("পদ নির্ণয়")) {
      category = QUESTION_TYPE_CODES.POD_NIRNOY;
    } else if (lowerName.includes("verb tense") || lowerName.includes("verb_tense") || lowerName.includes("ক্রিয়াপদ") || lowerName.includes("ক্রিয়াপদ") || lowerName.includes("ক্রিয়ার কাল") || lowerName.includes("ক্রিয়ার কাল")) {
      category = QUESTION_TYPE_CODES.VERB_TENSE;
    } else if (lowerName.includes("number in word") || lowerName.includes("numbers in word") || lowerName.includes("কথায় লেখ") || lowerName.includes("কথায় লেখা") || lowerName.includes("সংখ্যা কথায়") || lowerName.includes("সংখ্যা কথায়")) {
      category = QUESTION_TYPE_CODES.NUMBER_IN_WORDS;
    } else if (lowerName.includes("word meaning") || lowerName.includes("word_meaning") || lowerName.includes("শব্দার্থ")) {
      category = QUESTION_TYPE_CODES.WORD_MEANING;
    } else if (lowerName.includes("make sentence") || lowerName.includes("make_sentence") || lowerName.includes("sentence making") || lowerName.includes("বাক্য রচনা") || lowerName.includes("বাক্য তৈরি") || lowerName.includes("বাক্য গঠন")) {
      category = QUESTION_TYPE_CODES.MAKE_SENTENCES;
    } else if (lowerName.includes("make question") || lowerName.includes("make_question") || lowerName.includes("wh question") || lowerName.includes("wh_question") || lowerName.includes("question making") || lowerName.includes("প্রশ্ন তৈরি") || lowerName.includes("প্রশ্ন গঠন")) {
      category = QUESTION_TYPE_CODES.MAKE_QUESTION;
    } else if (lowerName.includes("descriptive question") || lowerName.includes("descriptive_question") || lowerName.includes("dq") || lowerName.includes("রচনামূলক প্রশ্ন")) {
      category = QUESTION_TYPE_CODES.DESCRIPTIVE_QUESTION;
    } else if (lowerName.includes("shuddho") || lowerName.includes("shudho") || lowerName.includes("ashuddho") || lowerName.includes("শুদ্ধ") || lowerName.includes("অশুদ্ধ")) {
      category = QUESTION_TYPE_CODES.SHUDDHO_ASHUDDHO;
    } else if (lowerName.includes("dan bam") || lowerName.includes("dan_bam") || lowerName.includes("বাম-ডান") || lowerName.includes("ডান-বাম") || lowerName.includes("মিলকরণ") || lowerName.includes("matching")) {
      category = QUESTION_TYPE_CODES.DAN_BAM_MILKORON;
    } else if (lowerName.includes("rearrange") || lowerName.includes("পুনর্বিন্যাস") || lowerName.includes("সাজিয়ে লেখ") || lowerName.includes("সাজিয়ে লেখ")) {
      category = QUESTION_TYPE_CODES.REARRANGE;
    } else if (lowerName.includes("short question") || lowerName.includes("short_question") || lowerName.includes("sq") || lowerName.includes("সংক্ষিপ্ত প্রশ্ন")) {
      category = QUESTION_TYPE_CODES.SHORT_QUESTION;
    } else if (lowerName.includes("math question") || lowerName.includes("math_question") || lowerName.includes("গণিত প্রশ্ন") || lowerName.includes("গণিত") || lowerName.includes("math")) {
      category = QUESTION_TYPE_CODES.MATH_QUESTION;
    } else if (lowerName.includes("grammar question") || lowerName.includes("grammar_question") || lowerName.includes("ব্যাকরণ প্রশ্ন") || lowerName.includes("ব্যাকরণ")) {
      category = QUESTION_TYPE_CODES.GRAMMAR_QUESTION;
    } else if (lowerName.includes("short answer") || (lowerName.includes("short") && !lowerName.includes("composition")) || lowerName.includes("sa")) {
      category = QUESTION_TYPE_CODES.SA;
    } else if (lowerName.includes("essence") || lowerName.includes("সারমর্ম")) {
      category = QUESTION_TYPE_CODES.ESSENCE;
    } else if (lowerName.includes("poem") || lowerName.includes("কবিতা")) {
      category = QUESTION_TYPE_CODES.POEM;
    } else if (lowerName.includes("thought expansion") || lowerName.includes("thought_expansion") || lowerName.includes("amplification") || lowerName.includes("ভাব-সম্প্রসারণ") || lowerName.includes("ভাবসম্প্রসারণ")) {
      category = QUESTION_TYPE_CODES.THOUGHT_EXPANSION;
    } else if (lowerName.includes("summary") || lowerName.includes("সারাংশ")) {
      category = QUESTION_TYPE_CODES.SUMMARY;
    }
  }

  const { data: chaptersData } = useQuery({
    ...trpc.academicChapter.list.queryOptions({
      limit: 100,
      subjectId: distStatus?.subjectId || "",
      isActive: true,
    }),
    enabled: Boolean(distStatus?.subjectId),
  });
  const chapters = chaptersData?.academicChapters || [];

  const { data: boardYearsData } = useQuery({
    ...trpc.questionPaper.getAvailableBoardYears.queryOptions({
      subjectId: distStatus?.subjectId || "",
      chapterId: selectedChapterId !== "All" ? selectedChapterId : undefined,
      category,
      questionTypeId: distStatus?.questionTypeId || undefined,
    }),
    enabled: Boolean(distStatus?.subjectId),
  });
  const boardYears = boardYearsData ?? [];

  const { data: sourcesData } = useQuery({
    ...trpc.questionPaper.getAvailableSources.queryOptions({
      subjectId: distStatus?.subjectId || "",
      chapterId: selectedChapterId !== "All" ? selectedChapterId : undefined,
      category,
      questionTypeId: distStatus?.questionTypeId || undefined,
    }),
    enabled: Boolean(distStatus?.subjectId),
  });
  const sources = sourcesData ?? [];

  const resolvedSlot = React.useMemo(() => {
    if (!paperQuery) return null;
    const topology = resolvePaperSlots(paperQuery, statuses ?? []);
    return topology.findSlot({
      distributionId,
      subSectionId: urlSubSectionId ?? (distStatus as any)?.subSectionId ?? null,
      sectionId: urlSectionId ?? (distStatus as any)?.sectionId ?? null,
    });
  }, [paperQuery, statuses, distributionId, urlSubSectionId, urlSectionId, distStatus]);

  const subSectionQuestionsCount = resolvedSlot
    ? resolvedSlot.slotAddedCount
    : (urlSubSectionId
        ? (paperQuery?.questions || []).filter((q: any) => q.subSectionId === urlSubSectionId && q.distributionId === distributionId).length
        : (urlSectionId
          ? (paperQuery?.questions || []).filter((q: any) => q.sectionId === urlSectionId && q.distributionId === distributionId).length
          : (distStatus?.addedCount || 0)));

  const policy = getQuestionTypePolicy(category || distStatus?.questionType?.code || distStatus?.questionTypeName);
  const distSelectionMode = (distStatus as any)?.selectionMode as string | null | undefined;
  const resolvedLimit = resolvedSlot?.slotPickLimit ?? urlLimit ?? distStatus?.targetCount ?? 1;
  const isSingleType =
    distSelectionMode === "SINGLE_WITH_ALT" ||
    distSelectionMode === "SINGLE_NO_ALT" ||
    (policy.selectionMode === "SINGLE" && resolvedLimit <= 1);

  const effectiveTargetCount = (isAlternativeMode || isExchangeMode)
    ? 1
    : (isSingleType ? 1 : (resolvedSlot?.slotPickLimit ?? urlLimit ?? distStatus?.targetCount ?? 0));
  const maxSelectable = (isAlternativeMode || isExchangeMode)
    ? 1
    : (isSingleType
        ? Math.max(0, 1 - subSectionQuestionsCount)
        : Math.max(0, effectiveTargetCount - subSectionQuestionsCount));

  const { data: availableData } = useAvailableQuestions(
    {
      subjectId: distStatus?.subjectId || "",
      questionTypeId: isAlternativeMode ? "" : (urlQuestionTypeIdParam || distStatus?.questionTypeId),
      category,
      search: debouncedSearch.trim() || undefined,
      chapterId: selectedChapterId !== "All" ? selectedChapterId : undefined,
      board: selectedBoard !== "All" ? selectedBoard : undefined,
      source: selectedSource !== "All" ? selectedSource : undefined,
      sort: selectedSort,
      mcqType: selectedMcqType !== "All" ? selectedMcqType : undefined,
      ownership: ownershipFilter,
      excludePaperId: paperId,
      page,
      limit,
    },
    Boolean(distStatus?.subjectId)
  );

  React.useEffect(() => {
    setPinnedRandomItems([]);
  }, [
    debouncedSearch,
    selectedChapterId,
    selectedBoard,
    selectedSource,
    selectedMcqType,
    ownershipFilter,
    onlyBookmarked,
  ]);

  const draftSlotKey = `${paperId}:${distributionId}:${urlSubSectionId || (distStatus as any)?.subSectionId || urlSectionId || (distStatus as any)?.sectionId || "default"}`;
  const hydratedDraftKeyRef = React.useRef<string | null>(null);

  // Hydrate selections when switching distributions/slots in multi-step wizard
  React.useEffect(() => {
    if (isAlternativeMode || isExchangeMode) {
      hydratedDraftKeyRef.current = null;
      return;
    }
    if (!distStatus) return;
    if (hydratedDraftKeyRef.current === draftSlotKey) return;
    hydratedDraftKeyRef.current = draftSlotKey;

    const existingDraft = useBuilderStore.getState().pickerDrafts[draftSlotKey];
    if (existingDraft) {
      setSelectedIds(existingDraft.selectedIds || []);
      setSelectedSubQuestionIdsMap(existingDraft.selectedSubQuestionIdsMap || {});
    } else {
      setSelectedIds([]);
      setSelectedSubQuestionIdsMap({});
    }
  }, [draftSlotKey, distStatus, isAlternativeMode, isExchangeMode]);

  // Keep current distribution's selections synced into pickerDrafts
  React.useEffect(() => {
    if (isAlternativeMode || isExchangeMode) return;
    if (hydratedDraftKeyRef.current !== draftSlotKey) return;

    if (selectedIds.length === 0) {
      setPickerDraft(draftSlotKey, null);
    } else {
      setPickerDraft(draftSlotKey, {
        paperId,
        distributionId,
        category,
        selectedIds,
        selectedSubQuestionIdsMap,
        sectionId: urlSectionId || (distStatus as any)?.sectionId || undefined,
        subSectionId: urlSubSectionId || (distStatus as any)?.subSectionId || undefined,
        label: distStatus?.questionTypeNameBn || distStatus?.questionTypeName || undefined,
      });
    }
  }, [
    draftSlotKey,
    paperId,
    distributionId,
    category,
    selectedIds,
    selectedSubQuestionIdsMap,
    urlSectionId,
    urlSubSectionId,
    distStatus,
    isAlternativeMode,
    isExchangeMode,
    setPickerDraft,
  ]);

  const otherDrafts = React.useMemo(
    () =>
      Object.entries(pickerDrafts).filter(
        ([k, d]) => d.paperId === paperId && k !== draftSlotKey && d.selectedIds.length > 0
      ),
    [pickerDrafts, paperId, draftSlotKey]
  );
  const otherDraftsQuestionCount = React.useMemo(
    () => otherDrafts.reduce((sum, [, d]) => sum + d.selectedIds.length, 0),
    [otherDrafts]
  );
  const totalDraftedQuestions = selectedIds.length + otherDraftsQuestionCount;

  if (paperLoading || statusesLoading) {
    return (
      <div className="flex flex-col w-full h-full min-h-screen bg-background p-3 sm:p-6 max-w-7xl mx-auto space-y-4 sm:space-y-6">
        <PageHeaderSkeleton hasBackButton actionCount={2} />
        <FilterToolbarSkeleton selectCount={4} showViewToggle={false} />
        <CardGridSkeleton count={6} variant="question" />
      </div>
    );
  }

  if (!distStatus) {
    return (
      <div className="flex flex-col h-screen items-center justify-center bg-background font-display">
        <p className="text-red-500 font-medium">নম্বর বণ্টন পাওয়া যায়নি।</p>
        <Button asChild className="mt-4">
          <Link href={`/question-papers/${paperId}/builder`}>বিল্ডারে ফিরে যান</Link>
        </Button>
      </div>
    );
  }

  const handleRandomSelect = async () => {
    if (isRandomSelecting) return;

    if (!isExchangeMode && !isAlternativeMode) {
      if (isSingleType && subSectionQuestionsCount >= 1) {
        toast.info("এই সেকশনে ১টি মূল প্রশ্ন ইতিমধ্যে যোগ করা হয়েছে। বিকল্প প্রশ্ন যোগ করতে বিল্ডারের অথবা অপশন ব্যবহার করুন।");
        return;
      }
      if (!isSingleType && maxSelectable <= 0) {
        toast.info("এই সেকশনের প্রশ্নের টার্গেট ইতিমধ্যে পূর্ণ হয়ে গেছে।");
        return;
      }
    }

    if (onlyBookmarked && bookmarkedIds.length === 0) {
      toast.error("বুকমার্ক করা কোনো প্রশ্ন পাওয়া যায়নি");
      return;
    }

    const requestedCount = (isExchangeMode || isAlternativeMode || isSingleType) ? 1 : maxSelectable;

    try {
      const res: any = await fetchRandomQuestions({
        subjectId: distStatus.subjectId,
        questionTypeId: (isAlternativeMode || isExchangeMode) ? "" : (urlQuestionTypeIdParam || distStatus.questionTypeId),
        category,
        search: debouncedSearch.trim() || undefined,
        chapterId: selectedChapterId !== "All" ? selectedChapterId : undefined,
        board: selectedBoard !== "All" ? selectedBoard : undefined,
        source: selectedSource !== "All" ? selectedSource : undefined,
        mcqType: selectedMcqType !== "All" ? selectedMcqType : undefined,
        ownership: ownershipFilter,
        excludePaperId: paperId,
        distributionId: (isAlternativeMode || isExchangeMode) ? undefined : distributionId,
        count: requestedCount,
        excludeQuestionIds: selectedIds.length > 0 ? selectedIds : undefined,
        currentQuestionId: isExchangeMode ? currentQuestionId : undefined,
        allowAssigned: isExchangeMode ? true : undefined,
        bookmarkedIds: onlyBookmarked ? bookmarkedIds : undefined,
      });

      const pickedItems: any[] = res?.items || [];
      if (pickedItems.length === 0) {
        toast.error("সিলেক্ট করার মতো কোনো প্রশ্ন পাওয়া যায়নি");
        return;
      }

      const pickedIds = pickedItems.map((q: any) => q.id);

      if (category === "SEEN_COMPREHENSION_1" || category === "SEEN_COMPREHENSION_2" || category === "UNSEEN_COMPREHENSION") {
        const nextSubMap: Record<string, string[]> = {};
        pickedItems.forEach((q: any) => {
          const subQuestions = Array.isArray(q.questions) ? q.questions : [];
          const assignedSet = new Set<string>(
            Array.isArray(q.assignedSubQuestionIds) ? q.assignedSubQuestionIds : []
          );
          const unselectedSubIds = subQuestions
            .filter((sq: any) => !assignedSet.has(sq.id))
            .map((sq: any) => sq.id);
          const subIds = unselectedSubIds.length > 0 ? unselectedSubIds : subQuestions.map((sq: any) => sq.id);
          if (subIds.length > 0) {
            nextSubMap[q.id] = subIds;
          }
        });
        setSelectedSubQuestionIdsMap(nextSubMap);
      } else {
        setSelectedSubQuestionIdsMap({});
      }

      setPinnedRandomItems(pickedItems);
      setSelectedIds(pickedIds);
      toast.success(`${toBengaliDigits(pickedIds.length)}টি প্রশ্ন র‍্যান্ডমভাবে সিলেক্ট করা হয়েছে!`);
    } catch (err: any) {
      toast.error(err?.message || "র‍্যান্ডম প্রশ্ন সিলেক্ট করা যায়নি");
    }
  };

  const qTypeNameEn = (distStatus.questionType?.nameEn || distStatus.questionTypeName || "").toLowerCase();
  const qTypeNameBn = (distStatus.questionType?.nameBn || distStatus.questionTypeNameBn || "").toLowerCase();
  const qTypeCode = (distStatus.questionType?.code || "").toLowerCase();
  const qTypeLabel = (distStatus.questionTypeLabel || "").toLowerCase();
  const combinedStr = `${qTypeNameEn} ${qTypeNameBn} ${qTypeCode} ${qTypeLabel}`.toLowerCase();

  const isMcqCategory = category === "MCQ";
  const hasActiveQuery = Boolean(search && search.trim() !== "");
  const hasActiveChapter = Boolean(selectedChapterId && selectedChapterId !== "All");
  const hasActiveMcqType = isMcqCategory && Boolean(selectedMcqType && selectedMcqType !== "All");
  const hasActiveBoard = Boolean(selectedBoard && selectedBoard !== "All");
  const hasActiveSource = Boolean(selectedSource && selectedSource !== "All");
  const hasActiveSort = Boolean(selectedSort && selectedSort !== "newest");
  const hasActiveBookmarked = Boolean(onlyBookmarked);
  const hasActiveOwnership = ownershipFilter !== "ALL";

  const hasAnyFilter = hasActiveOwnership || hasActiveBookmarked || hasActiveChapter || hasActiveMcqType || hasActiveBoard || hasActiveSource || hasActiveSort || hasActiveQuery;
  const activeFilterCount =
    (hasActiveOwnership ? 1 : 0) +
    (hasActiveBookmarked ? 1 : 0) +
    (hasActiveChapter ? 1 : 0) +
    (hasActiveMcqType ? 1 : 0) +
    (hasActiveBoard ? 1 : 0) +
    (hasActiveSource ? 1 : 0) +
    (hasActiveSort ? 1 : 0) +
    (hasActiveQuery ? 1 : 0);

  const handleResetAll = () => {
    setSearch("");
    setDebouncedSearch("");
    setSelectedChapterId("All");
    setSelectedBoard("All");
    setSelectedSource("All");
    setSelectedSort("newest");
    setSelectedMcqType("All");
    setOwnershipFilter("ALL");
    setOnlyBookmarked(false);
    setPage(1);
  };

  const isChapterApplicable = !["APPLICATION", "EMAIL", "LETTER", "SUMMARY", "ESSENCE", "POEM", "THOUGHT_EXPANSION", "NEWS_REPORT", "ESSAY", "SUBSTITUTION_TABLE", "CHANGING_SENTENCES", "PUNCTUATION"].includes(category);

  const currentDistIndex = statuses?.findIndex((s: any) => s.distributionId === distributionId) ?? -1;
  const prevDistStatus = currentDistIndex > 0 ? statuses?.[currentDistIndex - 1] : null;
  const nextDistStatus = currentDistIndex !== -1 && currentDistIndex < (statuses?.length || 0) - 1 ? statuses?.[currentDistIndex + 1] : null;

  const navigateToDistribution = (targetDistId: string) => {
    if (!isAlternativeMode && !isExchangeMode) {
      if (selectedIds.length > 0) {
        setPickerDraft(draftSlotKey, {
          paperId,
          distributionId,
          category,
          selectedIds,
          selectedSubQuestionIdsMap,
          sectionId: urlSectionId || (distStatus as any)?.sectionId || undefined,
          subSectionId: urlSubSectionId || (distStatus as any)?.subSectionId || undefined,
          label: distStatus?.questionTypeNameBn || distStatus?.questionTypeName || undefined,
        });
      } else {
        setPickerDraft(draftSlotKey, null);
      }
    }
    setPinnedRandomItems([]);
    router.push(`/question-papers/${paperId}/distributions/${targetDistId}/pick`);
  };

  const handleSaveExchange = async () => {
    if (isPublished) {
      toast.error("পাবলিশড প্রশ্নপত্রে প্রশ্ন পরিবর্তন করা যাবে না।");
      return;
    }
    if (!questionPaperQuestionId || selectedIds.length === 0) return;
    try {
      const res: any = await replaceQuestion({
        questionPaperId: paperId,
        questionPaperQuestionId,
        newQuestionId: selectedIds[0]!,
        questionType: category,
      });
      if (res?.ok === false) {
        toast.error(res.message || "প্রশ্ন পরিবর্তন করা যায়নি");
        return;
      }
      toast.success("প্রশ্নটি সফলভাবে পরিবর্তন করা হয়েছে!");
      router.push(`/question-papers/${paperId}/builder`);
    } catch (err: any) {
      toast.error(err?.message || "প্রশ্ন পরিবর্তন করা যায়নি");
    }
  };

  const handleSaveAlternative = async () => {
    if (isPublished) {
      toast.error("পাবলিশড প্রশ্নপত্রে বিকল্প প্রশ্ন যোগ করা যাবে না।");
      return;
    }
    if (!parentQuestionId || selectedIds.length === 0) return;
    try {
      await addAlternative({
        questionPaperId: paperId,
        parentQuestionId,
        questionId: selectedIds[0]!,
        questionType: category,
        orLabel: orLabel.trim() || "অথবা",
      });
      toast.success("বিকল্প (অথবা) প্রশ্ন সফলভাবে যুক্ত করা হয়েছে!");
      router.push(`/question-papers/${paperId}/builder`);
    } catch (err: any) {
      toast.error(err?.message || "বিকল্প প্রশ্ন যোগ করতে ব্যর্থ হয়েছে");
    }
  };

  const handleSaveAndContinue = async (goToNext = false) => {
    if (isPublished) {
      toast.error("পাবলিশড প্রশ্নপত্রে নতুন প্রশ্ন যোগ করা যাবে না।");
      return;
    }
    if (totalDraftedQuestions === 0) return;

    try {
      setIsSavingDrafts(true);

      const slotsToSave = otherDrafts.map(([, d]) => d);
      if (selectedIds.length > 0) {
        slotsToSave.push({
          paperId,
          distributionId,
          category,
          selectedIds,
          selectedSubQuestionIdsMap,
          sectionId: urlSectionId || (distStatus as any)?.sectionId || undefined,
          subSectionId: urlSubSectionId || (distStatus as any)?.subSectionId || undefined,
          label: distStatus?.questionTypeNameBn || distStatus?.questionTypeName || undefined,
        });
      }

      let totalSavedCount = 0;
      let lastAssignRes: any = null;

      for (const slotDraft of slotsToSave) {
        const res = await dispatchBulkAssignForCategory(
          bulkAssign,
          {
            questionPaperId: paperId,
            distributionId: slotDraft.distributionId,
            sectionId: slotDraft.sectionId,
            subSectionId: slotDraft.subSectionId,
          },
          slotDraft.category,
          slotDraft.selectedIds,
          slotDraft.selectedSubQuestionIdsMap
        );
        lastAssignRes = res;
        totalSavedCount += slotDraft.selectedIds.length;
      }

      clearPaperPickerDrafts(paperId);

      // Paired OR flow: if single-slot SINGLE_WITH_ALT and no other drafts, go straight to Step 2 (OR picker)
      const createdPrimaryId = lastAssignRes?.createdQuestionIds?.[0];
      if (slotsToSave.length === 1 && selectedIds.length === 1 && distSelectionMode === "SINGLE_WITH_ALT" && createdPrimaryId) {
        toast.success("মূল প্রশ্ন যুক্ত হয়েছে! এখন বিকল্প (অথবা) প্রশ্ন নির্বাচন করুন।");
        setSelectedIds([]);
        setPinnedRandomItems([]);
        setSelectedSubQuestionIdsMap({});
        const altParams = new URLSearchParams();
        altParams.set("mode", "alternative");
        altParams.set("parentQuestionId", createdPrimaryId);
        altParams.set("category", category);
        altParams.set("pairedFlow", "true");
        router.replace(`/question-papers/${paperId}/distributions/${distributionId}/pick?${altParams.toString()}`);
        return;
      }

      if (slotsToSave.length > 1) {
        toast.success(`${toBengaliDigits(slotsToSave.length)}টি সেকশনে মোট ${toBengaliDigits(totalSavedCount)}টি প্রশ্ন যুক্ত করা হয়েছে!`);
      } else {
        toast.success(`${toBengaliDigits(totalSavedCount)}টি প্রশ্ন যুক্ত করা হয়েছে!`);
      }

      const newTotal = subSectionQuestionsCount + selectedIds.length;
      const effectiveSecId = urlSectionId || (distStatus as any)?.sectionId;
      const effectiveSubId = urlSubSectionId || (distStatus as any)?.subSectionId;

      if (effectiveSecId && effectiveSubId && paperQuery?.sections) {
        const sec = paperQuery.sections.find((s: any) => s.id === effectiveSecId);
        if (sec?.subSections && sec.subSections.length > 0) {
          const currentIndex = sec.subSections.findIndex((s: any) => s.id === effectiveSubId);
          if (newTotal >= effectiveTargetCount && currentIndex !== -1 && currentIndex < sec.subSections.length - 1) {
            const nextSub = sec.subSections[currentIndex + 1];
            if (nextSub) {
              useBuilderStore.getState().setActiveTarget({ sectionId: effectiveSecId, subSectionId: nextSub.id });
            }
          }
        }
      }

      if (goToNext && nextDistStatus) {
        setSelectedIds([]);
        setPinnedRandomItems([]);
        setSelectedSubQuestionIdsMap({});
        router.push(`/question-papers/${paperId}/distributions/${nextDistStatus.distributionId}/pick`);
      } else {
        router.push(`/question-papers/${paperId}/builder`);
      }
    } catch (err: any) {
      toast.error(err?.message || "প্রশ্ন যুক্ত করতে ব্যর্থ হয়েছে");
    } finally {
      setIsSavingDrafts(false);
    }
  };

  return (
    <div className="flex flex-col w-full h-full min-h-0 max-h-full overflow-hidden bg-background font-display select-none">
      {/* Paired Primary + OR Banner */}
      {isAlternativeMode && isPairedFlow && (
        <div className="bg-indigo-50/80 dark:bg-indigo-950/30 border-b border-indigo-200/70 dark:border-indigo-800/40 px-3 sm:px-6 py-2 flex items-center justify-between gap-2 shrink-0">
          <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200 font-body">
            ধাপ ২/২: মূল প্রশ্ন যুক্ত হয়েছে — এখন একটি <strong className="font-bold">বিকল্প (অথবা)</strong> প্রশ্ন নির্বাচন করুন
          </p>
          <Link
            href={`/question-papers/${paperId}/builder`}
            className="text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:underline shrink-0"
          >
            এখনই নয়, ক্যানভাসে ফিরুন →
          </Link>
        </div>
      )}

      {/* Top Studio Header (Desktop + Mobile) */}
      <PickerStudioHeader
        paperId={paperId}
        title={
          isExchangeMode
            ? `প্রশ্ন পরিবর্তন: ${distStatus.questionTypeNameBn || distStatus.questionTypeName || distStatus.subjectName}`
            : isAlternativeMode
            ? `বিকল্প প্রশ্ন যোগ (${orLabel})`
            : `${distStatus.questionTypeNameBn || distStatus.questionTypeName || distStatus.subjectName}`
        }
        isExchangeMode={isExchangeMode}
        isAlternativeMode={isAlternativeMode}
        orLabel={orLabel}
        masterNumberParam={masterNumberParam}
        subSectionQuestionsCount={subSectionQuestionsCount}
        effectiveTargetCount={effectiveTargetCount}
        selectedCount={selectedIds.length}
        isAssigning={isAssigning}
        isAddingAlternative={isAddingAlternative}
        isReplacing={isReplacing}
        isRandomSelecting={isRandomSelecting}
        isRandomDisabled={
          isRandomSelecting ||
          (!isExchangeMode && !isAlternativeMode && ((isSingleType && subSectionQuestionsCount >= 1) || (!isSingleType && maxSelectable <= 0))) ||
          (!onlyBookmarked && availableData?.totalItems === 0) ||
          (onlyBookmarked && bookmarkedIds.length === 0)
        }
        onRandomSelect={handleRandomSelect}
        onOpenCustomQuestionModal={() => setIsCustomQuestionModalOpen(true)}
        canCreateCustom={!isPublished && !isExchangeMode}
        hasPrev={Boolean(prevDistStatus)}
        hasNext={Boolean(nextDistStatus)}
        onPrev={() => prevDistStatus && navigateToDistribution(prevDistStatus.distributionId)}
        onNext={() => nextDistStatus && navigateToDistribution(nextDistStatus.distributionId)}
      />

      {/* Main Workspace Body: Left Sidebar + Right Content Canvas (Constrained to max-w-7xl / 1440px) */}
      <div className="flex-1 flex min-h-0 w-full max-w-7xl 2xl:max-w-[1440px] mx-auto overflow-hidden border-x border-border/40">
        {/* Left Filter Sidebar (Desktop) - Fixed & Non-collapsible */}
        <aside className="w-64 lg:w-72 border-r border-border/80 bg-card/60 backdrop-blur-xs hidden md:flex flex-col shrink-0 select-none overflow-hidden z-20">
            {/* Sidebar Header */}
            <div className="h-[58px] px-3.5 sm:px-4 border-b border-border/80 flex items-center justify-between shrink-0 bg-card/95 backdrop-blur-xs shadow-2xs">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5 text-primary" />
                <span className="font-headline font-bold text-xs sm:text-sm text-foreground">ফিল্টারসমূহ</span>
                {activeFilterCount > 0 && (
                  <Badge className="px-1.5 py-0.2 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                    {toBengaliDigits(activeFilterCount)}
                  </Badge>
                )}
              </div>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 flex items-center gap-1 font-body cursor-pointer transition-colors"
                  title="সব ফিল্টার রিসেট করুন"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>রিসেট</span>
                </button>
              )}
            </div>

            {/* Scrollable Flat Filter Controls */}
            <div className="flex-1 overflow-y-auto">
              <PickerFilterControls
                onlyBookmarked={onlyBookmarked}
                bookmarkedCount={bookmarkedIds.length}
                onToggleBookmarked={() => {
                  setOnlyBookmarked(!onlyBookmarked);
                  setPage(1);
                }}
                isChapterApplicable={isChapterApplicable}
                chapters={chapters}
                selectedChapterId={selectedChapterId}
                onChapterChange={(val) => {
                  setSelectedChapterId(val);
                  setPage(1);
                }}
                isMcqCategory={isMcqCategory}
                selectedMcqType={selectedMcqType}
                onMcqTypeChange={(val) => {
                  setSelectedMcqType(val);
                  setPage(1);
                }}
                boardYears={boardYears}
                selectedBoard={selectedBoard}
                onBoardChange={(val) => {
                  setSelectedBoard(val);
                  setPage(1);
                }}
                sources={sources}
                selectedSource={selectedSource}
                onSourceChange={(val) => {
                  setSelectedSource(val);
                  setPage(1);
                }}
                ownershipFilter={ownershipFilter}
                onToggleOwnOnly={() => {
                  setOwnershipFilter(ownershipFilter === "OWN" ? "ALL" : "OWN");
                  setPage(1);
                }}
                sortOrder={selectedSort}
                onSortOrderChange={(val) => {
                  setSelectedSort(val);
                  setPage(1);
                }}
              />
            </div>
          </aside>

        {/* Right Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-background">
          {/* Sub-Header: Search Bar, Mobile Filters Trigger, Active Badges */}
          <div
            className={cn(
              "bg-card/95 backdrop-blur-xs border-b border-border/80 shrink-0 z-30 shadow-2xs px-2.5 sm:px-6 flex flex-col justify-center transition-all",
              hasAnyFilter ? "py-2 sm:py-2.5 min-h-[58px]" : "h-[58px]"
            )}
          >
            <div className="w-full flex flex-col gap-2">
              {/* Primary Search & Quick Actions Row */}
              <div className="flex items-center gap-1.5 sm:gap-2.5">
                {/* Mobile: Prominent Chapter Filter Dropdown (Outside Drawer) */}
                <div className="md:hidden flex-1 min-w-0">
                  {isChapterApplicable && chapters.length > 0 ? (
                    <Select
                      value={selectedChapterId}
                      onValueChange={(val) => {
                        setSelectedChapterId(val ?? "All");
                        setPage(1);
                      }}
                    >
                      <SelectTrigger
                        className={cn(
                          "w-full h-9 sm:h-9.5 px-2 sm:px-3 rounded-xl border text-xs shadow-2xs transition-colors truncate font-headline flex items-center justify-between",
                          hasActiveChapter
                            ? "bg-primary/10 border-primary/40 text-primary font-bold"
                            : "bg-card border-border/70 text-foreground hover:bg-muted/40"
                        )}
                      >
                        <div className="flex items-center gap-1.5 truncate">
                          <BookOpen className="hidden sm:block w-3.5 h-3.5 shrink-0 text-primary" />
                          <span className="truncate">
                            {hasActiveChapter
                              ? (chapters.find((ch: any) => ch.id === selectedChapterId)?.nameBn ||
                                 chapters.find((ch: any) => ch.id === selectedChapterId)?.nameEn ||
                                 "অধ্যায়")
                              : "সকল অধ্যায়"}
                          </span>
                        </div>
                      </SelectTrigger>
                      <SelectContent className="max-h-64 font-body">
                        <SelectItem value="All">সকল অধ্যায়</SelectItem>
                        {chapters.map((ch: any, idx: number) => (
                          <SelectItem key={ch.id} value={ch.id}>
                            <span
                              className="font-solaiman font-semibold text-primary"
                              style={{ fontFamily: '"SolaimanLipi", "Kalpurush", sans-serif' }}
                            >
                              {toBengaliDigits(idx + 1)}.
                            </span>{" "}
                            {ch.nameBn || ch.nameEn}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <div className="h-9 sm:h-9.5 px-2.5 sm:px-3 rounded-xl border border-border/70 bg-card text-xs text-muted-foreground font-headline flex items-center gap-1.5 truncate shadow-2xs">
                      <BookOpen className="hidden sm:block w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="truncate font-semibold text-foreground">
                        {distStatus.questionTypeNameBn || distStatus.questionTypeName || distStatus.subjectName || "সকল প্রশ্ন"}
                      </span>
                    </div>
                  )}
                </div>

                {/* Desktop: Primary Search Input Filter (Hidden on Mobile) */}
                <div className="hidden md:block relative flex-1 min-w-0">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                  <Input
                    ref={searchInputRef}
                    type="text"
                    placeholder="প্রশ্ন, উদ্দীপক বা কী-ওয়ার্ড লিখে সার্চ করুন..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-8.5 pr-16 h-9.5 rounded-xl border border-border/70 bg-muted/30 focus-visible:bg-background text-xs sm:text-sm text-foreground focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary/50 transition-all font-body shadow-2xs"
                  />
                  {hasActiveQuery ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch("");
                        setDebouncedSearch("");
                        setPage(1);
                        searchInputRef.current?.focus();
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted transition-colors cursor-pointer"
                      title="সার্চ ক্লিয়ার করুন"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground/80 bg-muted/80 border border-border/60 rounded-md absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none select-none">
                      Ctrl K
                    </kbd>
                  )}
                </div>

                {/* Available Questions Count Badge (Desktop) */}
                {availableData?.totalItems !== undefined && (
                  <div className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-muted/30 border border-border/60 text-xs text-muted-foreground font-body shrink-0 shadow-2xs">
                    <span>{hasActiveQuery ? "ফলাফল:" : "মোট প্রশ্ন:"}</span>
                    <strong className="text-foreground font-headline font-bold">
                      {toBengaliDigits(availableData.totalItems)}টি
                    </strong>
                  </div>
                )}

                {/* Create Custom Question Button */}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCustomQuestionModalOpen(true)}
                  disabled={isPublished}
                  className="h-9 w-9 sm:h-9.5 sm:w-auto px-0 sm:px-3 rounded-xl border-purple-200 dark:border-purple-800/40 bg-purple-50/70 dark:bg-purple-950/30 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-900/50 text-xs font-bold font-headline gap-1.5 cursor-pointer shrink-0 shadow-2xs transition-all active:scale-95"
                  title="নিজস্ব প্রশ্ন তৈরি করুন"
                  aria-label="নিজস্ব প্রশ্ন তৈরি করুন"
                >
                  <PlusCircle className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  <span className="hidden sm:inline">নিজস্ব প্রশ্ন</span>
                </Button>

                {/* Mobile Bookmarked Filter Pill */}
                <button
                  type="button"
                  onClick={() => {
                    setOnlyBookmarked(!onlyBookmarked);
                    setPage(1);
                  }}
                  className={cn(
                    "md:hidden relative h-9 w-9 px-0 sm:w-auto sm:px-2.5 rounded-xl sm:rounded-lg border inline-flex items-center justify-center sm:gap-1 text-xs font-bold font-headline transition-all cursor-pointer shrink-0 active:scale-95 shadow-2xs",
                    onlyBookmarked
                      ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                      : "bg-card border-border/70 text-foreground hover:bg-muted/50"
                  )}
                  title="বুকমার্ককৃত প্রশ্ন ফিল্টার"
                  aria-label="বুকমার্ককৃত প্রশ্ন ফিল্টার"
                >
                  <Bookmark
                    className={cn(
                      "w-3.5 h-3.5",
                      onlyBookmarked ? "fill-white text-white" : "fill-rose-500 text-rose-500"
                    )}
                  />
                  {bookmarkedIds.length > 0 && (
                    <span
                      className={cn(
                        "sm:hidden absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full text-[9px] font-bold flex items-center justify-center font-headline shadow-2xs",
                        onlyBookmarked
                          ? "bg-white text-rose-600 border border-rose-200"
                          : "bg-rose-600 text-white"
                      )}
                    >
                      {toBengaliDigits(bookmarkedIds.length)}
                    </span>
                  )}
                  <span className="hidden sm:inline text-[11px] font-semibold">
                    ({toBengaliDigits(bookmarkedIds.length)})
                  </span>
                </button>

                {/* Mobile Filter Sheet Trigger Button & Content */}
                <Sheet open={mobileFilterOpen} onOpenChange={setMobileFilterOpen}>
                  <SheetTrigger asChild>
                    <button
                      type="button"
                      className={cn(
                        "md:hidden h-9 px-2 sm:px-2.5 rounded-xl sm:rounded-lg border inline-flex items-center gap-1 sm:gap-1.5 text-xs font-bold font-headline transition-all shrink-0 cursor-pointer active:scale-95 shadow-2xs",
                        activeFilterCount > 0
                          ? "bg-primary text-primary-foreground border-primary shadow-xs"
                          : "bg-card border-border/70 text-foreground hover:bg-muted/50"
                      )}
                      title="ফিল্টারসমূহ খুলুন"
                      aria-label="ফিল্টারসমূহ খুলুন"
                    >
                      <Filter className="w-3.5 h-3.5 shrink-0" />
                      <span>ফিল্টার</span>
                      {activeFilterCount > 0 && (
                        <span className="min-w-4 h-4 px-1 rounded-full bg-white text-primary text-[10px] font-bold flex items-center justify-center font-headline ml-0.5">
                          {toBengaliDigits(activeFilterCount)}
                        </span>
                      )}
                    </button>
                  </SheetTrigger>

                  <SheetContent
                    side="bottom"
                    className="rounded-t-2xl max-h-[76vh] flex flex-col p-0 border-t border-border/60 bg-card text-foreground shadow-2xl focus:outline-hidden overflow-hidden"
                  >
                    {/* Grab Handle */}
                    <div className="w-8 h-1 rounded-full bg-muted-foreground/25 mx-auto mt-1.5 mb-0 shrink-0" />

                    {/* Sheet Header */}
                    <SheetHeader className="px-3 py-1.5 border-b border-border/40 text-left shrink-0">
                      <SheetTitle className="text-xs font-bold font-headline flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <div className="w-6 h-6 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <SlidersHorizontal className="w-3 h-3" />
                          </div>
                          <span>সার্চ ও ফিল্টার</span>
                          {activeFilterCount > 0 && (
                            <span className="px-1.5 py-0 rounded-full bg-primary text-primary-foreground text-[10px] font-bold leading-4">
                              {toBengaliDigits(activeFilterCount)}
                            </span>
                          )}
                        </div>

                        {activeFilterCount > 0 && (
                          <button
                            type="button"
                            onClick={handleResetAll}
                            className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 px-2 py-0.5 rounded-md flex items-center gap-1 font-body cursor-pointer transition-all active:scale-95"
                          >
                            <RotateCcw className="w-2.5 h-2.5" />
                            <span>সব রিসেট</span>
                          </button>
                        )}
                      </SheetTitle>
                    </SheetHeader>

                    {/* Sheet Body */}
                    <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2 font-body text-xs">
                      {/* Active Filter Chips Strip inside Drawer */}
                      {activeFilterCount > 0 && (
                        <div className="flex items-center gap-1 flex-wrap pb-1.5 border-b border-border/40">
                          <span className="text-[10px] font-semibold text-muted-foreground">সক্রিয়:</span>
                          {hasActiveQuery && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium text-[10px] border border-primary/25">
                              <Search className="w-2.5 h-2.5 text-primary shrink-0" />
                              <span className="truncate max-w-[140px]">&quot;{search}&quot;</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSearch("");
                                  setDebouncedSearch("");
                                  setPage(1);
                                }}
                                className="hover:opacity-75 cursor-pointer"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </span>
                          )}
                          {hasActiveMcqType && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium text-[10px] border border-primary/25">
                              <span>{MCQ_TYPE_OPTIONS.find((t) => t.value === selectedMcqType)?.labelBn || selectedMcqType}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedMcqType("All");
                                  setPage(1);
                                }}
                                className="hover:opacity-75 cursor-pointer"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </span>
                          )}
                          {hasActiveChapter && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium text-[10px] border border-primary/25">
                              <span className="truncate max-w-[140px]">
                                {chapters.find((ch: any) => ch.id === selectedChapterId)?.nameBn ||
                                  chapters.find((ch: any) => ch.id === selectedChapterId)?.nameEn}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedChapterId("All");
                                  setPage(1);
                                }}
                                className="hover:opacity-75 cursor-pointer"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </span>
                          )}
                          {hasActiveBoard && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium text-[10px] border border-primary/25">
                              <span>{selectedBoard}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedBoard("All");
                                  setPage(1);
                                }}
                                className="hover:opacity-75 cursor-pointer"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </span>
                          )}
                          {hasActiveSource && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium text-[10px] border border-primary/25">
                              <span>{selectedSource}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedSource("All");
                                  setPage(1);
                                }}
                                className="hover:opacity-75 cursor-pointer"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </span>
                          )}
                          {hasActiveOwnership && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-700 dark:text-purple-300 font-medium text-[10px] border border-purple-500/25">
                              <Sparkles className="w-2.5 h-2.5 text-purple-600 dark:text-purple-400 shrink-0" />
                              <span>নিজস্ব প্রশ্ন</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setOwnershipFilter("ALL");
                                  setPage(1);
                                }}
                                className="hover:opacity-75 cursor-pointer"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </span>
                          )}
                          {hasActiveSort && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium text-[10px] border border-primary/25">
                              <span>{selectedSort === "oldest" ? "পুরাতনগুলো আগে" : "নতুনগুলো আগে"}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedSort("newest");
                                  setPage(1);
                                }}
                                className="hover:opacity-75 cursor-pointer"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </span>
                          )}
                        </div>
                      )}

                      {/* Primary Search Bar in Sheet */}
                      <div className="space-y-1">
                        <label className="font-bold text-foreground flex items-center gap-1.5 font-headline text-[11px]">
                          <Search className="w-3 h-3 text-primary" />
                          <span>প্রশ্ন সার্চ</span>
                        </label>
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                          <Input
                            type="text"
                            placeholder="প্রশ্ন, উদ্দীপক বা কী-ওয়ার্ড লিখে সার্চ..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-8 pr-7 h-8 rounded-lg border border-border/60 bg-background text-xs font-body shadow-2xs focus-visible:ring-1 focus-visible:ring-primary"
                          />
                          {hasActiveQuery && (
                            <button
                              type="button"
                              onClick={() => {
                                setSearch("");
                                setDebouncedSearch("");
                                setPage(1);
                              }}
                              className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-muted-foreground hover:text-foreground rounded-full hover:bg-muted transition-colors cursor-pointer"
                              title="সার্চ ক্লিয়ার করুন"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* MCQ Type Filter in Sheet */}
                      {isMcqCategory && (
                        <div className="space-y-1">
                          <label className="font-bold text-foreground flex items-center gap-1.5 font-headline text-[11px]">
                            <HelpCircle className="w-3 h-3 text-primary" />
                            <span>MCQ ধরন</span>
                          </label>
                          <Select
                            value={selectedMcqType}
                            onValueChange={(val) => {
                              setSelectedMcqType(val ?? "All");
                              setPage(1);
                            }}
                          >
                            <SelectTrigger className="w-full h-8 px-2.5 rounded-lg bg-background border border-border/60 text-xs shadow-2xs focus:ring-1 focus:ring-primary font-body">
                              <div className="flex items-center gap-1.5 truncate">
                                <HelpCircle className="w-3 h-3 text-muted-foreground shrink-0" />
                                <SelectValue placeholder="সকল প্রকার" />
                              </div>
                            </SelectTrigger>
                            <SelectContent className="max-h-64 font-body">
                              <SelectItem value="All">সকল প্রকার</SelectItem>
                              {MCQ_TYPE_OPTIONS.map((item) => (
                                <SelectItem key={item.value} value={item.value}>
                                  {item.labelBn}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      {/* Reference / Board & Source in compact grid */}
                      {(boardYears.length > 0 || sources.length > 0) && (
                        <div className={cn("grid gap-2", boardYears.length > 0 && sources.length > 0 ? "grid-cols-2" : "grid-cols-1")}>
                          {boardYears.length > 0 && (
                            <div className="space-y-1 min-w-0">
                              <label className="font-bold text-foreground flex items-center gap-1 text-[11px] font-headline">
                                <Tag className="w-3 h-3 text-primary shrink-0" />
                                <span className="truncate">রেফারেন্স / বোর্ড</span>
                              </label>
                              <Select
                                value={selectedBoard}
                                onValueChange={(val) => {
                                  setSelectedBoard(val ?? "All");
                                  setPage(1);
                                }}
                              >
                                <SelectTrigger className="w-full h-8 px-2.5 rounded-lg bg-background border border-border/60 text-xs shadow-2xs focus:ring-1 focus:ring-primary">
                                  <div className="flex items-center gap-1.5 truncate">
                                    <SelectValue placeholder="সকল রেফারেন্স" />
                                  </div>
                                </SelectTrigger>
                                <SelectContent className="max-h-64 font-body">
                                  <SelectItem value="All">সকল রেফারেন্স</SelectItem>
                                  {boardYears.map((item: any) => (
                                    <SelectItem key={item.rawRef} value={item.rawRef}>
                                      🏷️ {item.rawRef} ({toBengaliDigits(item.count)})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          )}

                          {sources.length > 0 && (
                            <div className="space-y-1 min-w-0">
                              <label className="font-bold text-foreground flex items-center gap-1 text-[11px] font-headline">
                                <FileText className="w-3 h-3 text-primary shrink-0" />
                                <span className="truncate">উৎস</span>
                              </label>
                              <Select
                                value={selectedSource}
                                onValueChange={(val) => {
                                  setSelectedSource(val ?? "All");
                                  setPage(1);
                                }}
                              >
                                <SelectTrigger className="w-full h-8 px-2.5 rounded-lg bg-background border border-border/60 text-xs shadow-2xs focus:ring-1 focus:ring-primary">
                                  <div className="flex items-center gap-1.5 truncate">
                                    <SelectValue placeholder="সকল উৎস" />
                                  </div>
                                </SelectTrigger>
                                <SelectContent className="max-h-64 font-body">
                                  <SelectItem value="All">সকল উৎস</SelectItem>
                                  {sources.map((item: any) => (
                                    <SelectItem key={item.rawSource} value={item.rawSource}>
                                      📚 {item.rawSource} ({toBengaliDigits(item.count)})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Ownership Filter in Sheet */}
                      <div className="space-y-1">
                        <label className="font-bold text-foreground flex items-center gap-1.5 font-headline text-[11px]">
                          <Sparkles className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                          <span>প্রশ্নের উৎস</span>
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <Button
                            type="button"
                            variant={ownershipFilter === "ALL" ? "default" : "outline"}
                            size="sm"
                            onClick={() => {
                              setOwnershipFilter("ALL");
                              setPage(1);
                            }}
                            className={cn(
                              "h-8 rounded-lg text-xs font-bold font-headline transition-all cursor-pointer",
                              ownershipFilter === "ALL"
                                ? "bg-primary text-primary-foreground"
                                : "bg-card border-border/70 text-foreground"
                            )}
                          >
                            সকল প্রশ্ন
                          </Button>
                          <Button
                            type="button"
                            variant={ownershipFilter === "OWN" ? "default" : "outline"}
                            size="sm"
                            onClick={() => {
                              setOwnershipFilter(ownershipFilter === "OWN" ? "ALL" : "OWN");
                              setPage(1);
                            }}
                            className={cn(
                              "h-8 rounded-lg text-xs font-bold font-headline transition-all cursor-pointer flex items-center gap-1",
                              ownershipFilter === "OWN"
                                ? "bg-purple-600 text-white hover:bg-purple-700"
                                : "bg-card border-purple-200 dark:border-purple-800/40 text-purple-700 dark:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/30"
                            )}
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>নিজস্ব প্রশ্ন</span>
                          </Button>
                        </div>
                      </div>

                      {/* Sort Order in Sheet */}
                      <div className="space-y-1">
                        <label className="font-bold text-foreground flex items-center gap-1.5 text-[11px] font-headline">
                          <ArrowUpDown className="w-3 h-3 text-primary" />
                          <span>সাজান</span>
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSort("newest");
                              setPage(1);
                            }}
                            className={`h-8 px-2 rounded-lg text-xs font-bold text-center transition-all cursor-pointer active:scale-95 ${
                              selectedSort === "newest"
                                ? "bg-primary text-primary-foreground shadow-xs"
                                : "bg-background text-muted-foreground border border-border/60 hover:bg-muted/60"
                            }`}
                          >
                            নতুনগুলো আগে
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedSort("oldest");
                              setPage(1);
                            }}
                            className={`h-8 px-2 rounded-lg text-xs font-bold text-center transition-all cursor-pointer active:scale-95 ${
                              selectedSort === "oldest"
                                ? "bg-primary text-primary-foreground shadow-xs"
                                : "bg-background text-muted-foreground border border-border/60 hover:bg-muted/60"
                            }`}
                          >
                            পুরাতনগুলো আগে
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Sticky Action Footer */}
                    <div className="px-3 py-1.5 pb-[calc(0.4rem+env(safe-area-inset-bottom,0px))] bg-background/95 backdrop-blur-md border-t border-border/50 flex items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleResetAll}
                        disabled={activeFilterCount === 0}
                        className="h-8.5 px-3 rounded-lg font-bold flex items-center gap-1 border-border text-foreground shrink-0 disabled:opacity-40 cursor-pointer font-headline text-xs"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>রিসেট</span>
                      </Button>

                      <Button
                        type="button"
                        onClick={() => setMobileFilterOpen(false)}
                        className="flex-1 h-8.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground font-bold flex items-center justify-center gap-1.5 shadow-xs active:scale-[0.99] transition-transform cursor-pointer font-headline text-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>ফলাফল দেখুন</span>
                      </Button>
                    </div>
                  </SheetContent>
                </Sheet>
              </div>

              {/* Active Filter Chips Strip */}
              {hasAnyFilter && (
                <div className="flex items-center justify-between gap-2 pt-0.5 text-xs font-display overflow-hidden">
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 flex-1 min-w-0">
                    <span className="text-[11px] font-semibold text-muted-foreground mr-0.5 font-headline shrink-0">
                      সক্রিয়:
                    </span>

                    {/* Search Query Filter Pill */}
                    {hasActiveQuery && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/25 text-xs font-medium font-body shadow-2xs animate-in fade-in duration-150 shrink-0">
                        <Search className="w-3 h-3 text-primary shrink-0" />
                        <span className="truncate max-w-[140px] sm:max-w-[200px]">
                          সার্চ: &quot;{search}&quot;
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSearch("");
                            setDebouncedSearch("");
                            setPage(1);
                          }}
                          className="rounded-full p-0.5 hover:bg-primary/20 text-primary transition-colors cursor-pointer ml-0.5 shrink-0"
                          title="সার্চ ফিল্টার বাদ দিন"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )}

                    {/* Bookmarked Filter Pill */}
                    {hasActiveBookmarked && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/25 text-xs font-medium font-body shadow-2xs animate-in fade-in duration-150 shrink-0">
                        <Bookmark className="w-3 h-3 fill-rose-500 text-rose-500 shrink-0" />
                        <span>বুকমার্ককৃত</span>
                        <button
                          type="button"
                          onClick={() => {
                            setOnlyBookmarked(false);
                            setPage(1);
                          }}
                          className="rounded-full p-0.5 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer ml-0.5 shrink-0"
                          title="বুকমার্ক ফিল্টার বাদ দিন"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )}

                    {/* Ownership / Own Question Filter Pill */}
                    {hasActiveOwnership && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/25 text-xs font-medium font-body shadow-2xs animate-in fade-in duration-150 shrink-0">
                        <Sparkles className="w-3 h-3 text-purple-600 dark:text-purple-400 shrink-0" />
                        <span>নিজস্ব প্রশ্ন</span>
                        <button
                          type="button"
                          onClick={() => {
                            setOwnershipFilter("ALL");
                            setPage(1);
                          }}
                          className="rounded-full p-0.5 hover:bg-purple-500/20 text-purple-600 dark:text-purple-400 transition-colors cursor-pointer ml-0.5 shrink-0"
                          title="নিজস্ব প্রশ্ন ফিল্টার বাদ দিন"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )}

                    {/* Chapter Filter Pill */}
                    {hasActiveChapter && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/25 text-xs font-medium font-body shadow-2xs animate-in fade-in duration-150 shrink-0">
                        <BookOpen className="w-3 h-3 text-primary shrink-0" />
                        <span className="truncate max-w-[170px] sm:max-w-[200px]">
                          অধ্যায়: {chapters.find((ch: any) => ch.id === selectedChapterId)?.nameBn ||
                            chapters.find((ch: any) => ch.id === selectedChapterId)?.nameEn}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedChapterId("All");
                            setPage(1);
                          }}
                          className="rounded-full p-0.5 hover:bg-primary/20 text-primary transition-colors cursor-pointer ml-0.5 shrink-0"
                          title="অধ্যায় ফিল্টার বাদ দিন"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )}

                    {/* MCQ Type Filter Pill */}
                    {hasActiveMcqType && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/25 text-xs font-medium font-body shadow-2xs animate-in fade-in duration-150 shrink-0">
                        <HelpCircle className="w-3 h-3 text-primary shrink-0" />
                        <span>ধরন: {MCQ_TYPE_OPTIONS.find((t) => t.value === selectedMcqType)?.labelBn || selectedMcqType}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedMcqType("All");
                            setPage(1);
                          }}
                          className="rounded-full p-0.5 hover:bg-primary/20 text-primary transition-colors cursor-pointer ml-0.5 shrink-0"
                          title="MCQ ধরন ফিল্টার বাদ দিন"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )}

                    {/* Reference / Board Filter Pill */}
                    {hasActiveBoard && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/25 text-xs font-medium font-body shadow-2xs animate-in fade-in duration-150 shrink-0">
                        <Tag className="w-3 h-3 text-primary shrink-0" />
                        <span className="truncate max-w-[150px] sm:max-w-[180px]">বোর্ড: {selectedBoard}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBoard("All");
                            setPage(1);
                          }}
                          className="rounded-full p-0.5 hover:bg-primary/20 text-primary transition-colors cursor-pointer ml-0.5 shrink-0"
                          title="রেফারেন্স ফিল্টার বাদ দিন"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )}

                    {/* Source Filter Pill */}
                    {hasActiveSource && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/25 text-xs font-medium font-body shadow-2xs animate-in fade-in duration-150 shrink-0">
                        <FileText className="w-3 h-3 text-primary shrink-0" />
                        <span className="truncate max-w-[150px] sm:max-w-[180px]">উৎস: {selectedSource}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSource("All");
                            setPage(1);
                          }}
                          className="rounded-full p-0.5 hover:bg-primary/20 text-primary transition-colors cursor-pointer ml-0.5 shrink-0"
                          title="উৎস ফিল্টার বাদ দিন"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )}

                    {/* Sort Order Pill */}
                    {hasActiveSort && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted border border-border/70 text-foreground text-xs font-medium font-body shadow-2xs animate-in fade-in duration-150 shrink-0">
                        <ArrowUpDown className="w-3 h-3 text-muted-foreground shrink-0" />
                        <span className="shrink-0">সাজান: {selectedSort === "oldest" ? "পুরাতনগুলো আগে" : "নতুনগুলো আগে"}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSort("newest");
                            setPage(1);
                          }}
                          className="rounded-full p-0.5 hover:bg-muted-foreground/20 text-muted-foreground hover:text-foreground transition-colors cursor-pointer ml-0.5 shrink-0"
                          title="ক্রম পরিবর্তন বাদ দিন"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    )}
                  </div>

                  {/* Reset All Filters Button */}
                  <button
                    type="button"
                    onClick={handleResetAll}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 transition-colors cursor-pointer shrink-0 font-headline ml-auto active:scale-95 pl-1.5 border-l border-border/50"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span className="hidden xs:inline">সব রিসেট</span>
                    <span className="xs:hidden">রিসেট</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Main Content Question Canvas */}
          <main className="flex-1 overflow-auto p-3 sm:p-6">
            <div className="w-full space-y-4 sm:space-y-6 pb-28 sm:pb-32">
              {/* Alternative Mode Notification Banner */}
              {isAlternativeMode && (
                <div className="bg-primary/5 border border-primary/25 rounded-2xl p-3 sm:px-4.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs font-display">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                      <Split className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-bold text-foreground font-headline flex items-center gap-2 flex-wrap">
                        <span>বিকল্প প্রশ্ন যোগ মোড</span>
                        <Badge className="bg-primary text-primary-foreground text-[10px] py-0 px-2 font-headline">
                          {orLabel}
                        </Badge>
                      </div>
                      <p className="text-[11px] sm:text-xs text-muted-foreground font-body mt-0.5 leading-relaxed break-words whitespace-normal">
                        {masterNumberParam ? `প্রশ্ন নং ${toBengaliDigits(masterNumberParam)}-এর জন্য ` : ""}
                        বিকল্প হিসেবে ১টি প্রশ্ন সিলেক্ট করুন।
                        {primaryMarksParam ? ` (মান: ${toBengaliDigits(primaryMarksParam)})` : ""}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="w-full sm:w-auto text-xs border-primary/30 text-primary hover:bg-primary/10 cursor-pointer shrink-0 rounded-xl font-bold font-headline h-8 px-3"
                  >
                    <Link href={`/question-papers/${paperId}/builder`}>
                      বাতিল ও ক্যানভাসে ফিরুন
                    </Link>
                  </Button>
                </div>
              )}

              {/* Exchange Mode Notification Banner */}
              {isExchangeMode && (
                <div className="bg-amber-500/5 border border-amber-500/25 rounded-2xl p-3 sm:px-4.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs font-display">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                      <ArrowLeftRight className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-bold text-foreground font-headline flex items-center gap-2 flex-wrap">
                        <span>প্রশ্ন পরিবর্তন মোড</span>
                        {masterNumberParam && (
                          <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-300/40 text-[10px] py-0 px-2 font-headline">
                            প্রশ্ন নং {toBengaliDigits(masterNumberParam)}
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] sm:text-xs text-muted-foreground font-body mt-0.5 leading-relaxed break-words whitespace-normal">
                        {masterNumberParam ? `প্রশ্ন নং ${toBengaliDigits(masterNumberParam)}-এর স্থলে ` : ""}
                        একই পজিশনে পরিবর্তন করতে তালিকা থেকে ১টি নতুন প্রশ্ন সিলেক্ট করুন।
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    asChild
                    className="w-full sm:w-auto text-xs border-amber-500/30 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 cursor-pointer shrink-0 rounded-xl font-bold font-headline h-8 px-3"
                  >
                    <Link href={`/question-papers/${paperId}/builder`}>
                      বাতিল ও ক্যানভাসে ফিরুন
                    </Link>
                  </Button>
                </div>
              )}

              {/* Published Warning Banner */}
              {isPublished && (
                <div className="mb-3.5 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-amber-900 dark:text-amber-200 shadow-2xs font-body">
                  <div className="flex items-center gap-2.5">
                    <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
                    <div>
                      <h4 className="font-bold text-xs sm:text-sm font-headline">প্রশ্নপত্রটি প্রকাশিত (Published) অবস্থায় রয়েছে</h4>
                      <p className="text-[11px] sm:text-xs text-amber-800 dark:text-amber-300">প্রশ্নপত্র প্রকাশিত থাকায় নতুন কোনো প্রশ্ন যোগ, নির্বাচন বা পরিবর্তন করা বন্ধ রয়েছে।</p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    asChild
                    className="border-amber-400 dark:border-amber-700 font-headline text-xs shrink-0"
                  >
                    <Link href={`/question-papers/${paperId}/builder`}>বিল্ডারে ফিরুন</Link>
                  </Button>
                </div>
              )}

              {/* Question Grid */}
              <QuestionGrid
                subjectId={distStatus.subjectId}
                questionTypeId={(isAlternativeMode || isExchangeMode) ? "" : (urlQuestionTypeIdParam || distStatus.questionTypeId)}
                category={category}
                search={debouncedSearch}
                chapterId={selectedChapterId}
                board={selectedBoard}
                source={selectedSource}
                sort={selectedSort}
                mcqType={selectedMcqType}
                ownership={ownershipFilter}
                excludePaperId={paperId}
                distributionId={(isAlternativeMode || isExchangeMode) ? undefined : distributionId}
                selectedIds={selectedIds}
                pinnedItems={pinnedRandomItems}
                selectedSubQuestionIdsMap={selectedSubQuestionIdsMap}
                onToggleSubQuestion={handleToggleSubQuestion}
                onSelectGroup={handleSelectGroup}
                onSetSubQuestions={handleSetSubQuestions}
                distMarkDistribution={distStatus?.markDistribution}
                distTargetMarks={distStatus?.marksPerQuestion ?? distStatus?.totalMarks}
                page={page}
                limit={limit}
                onPageChange={setPage}
                onLimitChange={setLimit}
                onlyBookmarked={onlyBookmarked}
                bookmarkedIds={bookmarkedIds}
                isExchangeMode={isExchangeMode}
                currentQuestionId={currentQuestionId}
                onCreateCustomQuestion={() => setIsCustomQuestionModalOpen(true)}
                onResetFilters={handleResetAll}
                onResetOwnership={() => {
                  setOwnershipFilter("ALL");
                  setPage(1);
                }}
                onClearSearch={() => {
                  setSearch("");
                  setDebouncedSearch("");
                  setPage(1);
                  searchInputRef.current?.focus();
                }}
                onResetBookmarks={() => {
                  setOnlyBookmarked(false);
                  setPage(1);
                }}
                onToggle={(id) => {
                  setSelectedIds((prev) => {
                    if (prev.includes(id)) {
                      setSelectedSubQuestionIdsMap((m) => {
                        const next = { ...m };
                        delete next[id];
                        return next;
                      });
                      return prev.filter((item) => item !== id);
                    }
                    if (isAlternativeMode || isExchangeMode) {
                      return [id];
                    }
                    if (isSingleType) {
                      if (subSectionQuestionsCount >= 1) {
                        toast.error(
                          "এই অংশে ১টি মূল প্রশ্ন ইতিমধ্যে যুক্ত আছে। বিকল্প প্রশ্ন যোগ করতে বিল্ডারে গিয়ে 'বিকল্প (অথবা) যোগ করুন' ব্যবহার করুন।"
                        );
                        return prev;
                      }
                      return [id];
                    }
                    if (effectiveTargetCount > 0 && prev.length >= maxSelectable) {
                      if (maxSelectable === 0) {
                        toast.error("এই সেকশনের প্রশ্নের টার্গেট ইতিমধ্যে পূর্ণ হয়ে গেছে।");
                      } else {
                        toast.error(
                          `আপনি এই সেকশনে সর্বোচ্চ ${toBengaliDigits(maxSelectable)}টি প্রশ্ন সিলেক্ট করতে পারবেন।`
                        );
                      }
                      return prev;
                    }
                    return [...prev, id];
                  });
                }}
              />
            </div>
          </main>
        </div>
      </div>

      {/* Floating Action Dock */}
      <PickerSelectionDock
        paperId={paperId}
        isExchangeMode={isExchangeMode}
        isAlternativeMode={isAlternativeMode}
        isSingleType={isSingleType}
        selectedCount={selectedIds.length}
        totalDraftedQuestions={totalDraftedQuestions}
        otherDraftsCount={otherDrafts.length}
        otherDraftsQuestionCount={otherDraftsQuestionCount}
        maxSelectable={maxSelectable}
        isPublished={isPublished}
        isReplacing={isReplacing}
        isAddingAlternative={isAddingAlternative}
        isAssigning={isAssigning}
        isSavingDrafts={isSavingDrafts}
        onSaveExchange={handleSaveExchange}
        onSaveAlternative={handleSaveAlternative}
        onSaveBulk={() => handleSaveAndContinue(false)}
      />

      {/* Quick Create Custom Question Modal */}
      <QuickCreateQuestionModal
        open={isCustomQuestionModalOpen}
        onOpenChange={setIsCustomQuestionModalOpen}
        paperId={paperId}
        distributionId={distributionId}
        subjectId={distStatus?.subjectId || ""}
        subjectName={distStatus?.subjectName}
        className={paperQuery?.className}
        category={category}
        defaultChapterId={selectedChapterId !== "All" ? selectedChapterId : undefined}
        defaultSearchText={debouncedSearch || search}
        sectionId={urlSectionId}
        subSectionId={urlSubSectionId}
        autoAssign={true}
        onSuccess={(newQuestionId, wasAutoAssigned) => {
          if (newQuestionId && !wasAutoAssigned) {
            setSelectedIds((prev) => [newQuestionId, ...prev.filter((id) => id !== newQuestionId)]);
          }
          if (search || debouncedSearch) {
            setSearch("");
            setDebouncedSearch("");
            setPage(1);
          }
        }}
      />
    </div>
  );
};
