import { create } from "zustand"

export type SupportTopic =
  | "BILLING"
  | "QUESTION_PAPER"
  | "OMR"
  | "ONLINE_EXAM"
  | "TECHNICAL"
  | "GENERAL"

export type SupportViewMode = "chat" | "list"

interface SupportState {
  isOpen: boolean
  viewMode: SupportViewMode
  activeConversationId: string | null
  selectedTopic: SupportTopic
  setIsOpen: (isOpen: boolean) => void
  toggleOpen: () => void
  setViewMode: (viewMode: SupportViewMode) => void
  setActiveConversationId: (id: string | null) => void
  setSelectedTopic: (topic: SupportTopic) => void
  openNewChat: (topic?: SupportTopic) => void
  openThread: (conversationId: string) => void
}

export const useSupportStore = create<SupportState>((set) => ({
  isOpen: false,
  viewMode: "chat",
  activeConversationId: null,
  selectedTopic: "GENERAL",
  setIsOpen: (isOpen) => set({ isOpen }),
  toggleOpen: () => set((state) => ({ isOpen: !state.isOpen })),
  setViewMode: (viewMode) => set({ viewMode }),
  setActiveConversationId: (activeConversationId) => set({ activeConversationId }),
  setSelectedTopic: (selectedTopic) => set({ selectedTopic }),
  openNewChat: (topic = "GENERAL") =>
    set({
      isOpen: true,
      viewMode: "chat",
      activeConversationId: null,
      selectedTopic: topic,
    }),
  openThread: (conversationId) =>
    set({
      isOpen: true,
      viewMode: "chat",
      activeConversationId: conversationId,
    }),
}))
