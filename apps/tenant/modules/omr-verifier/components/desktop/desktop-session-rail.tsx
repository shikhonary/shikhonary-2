"use client";

import React from "react";
import { FolderKanban, Plus, Zap } from "lucide-react";
import { toBengaliDigits } from "@workspace/utils";

export interface OmrSessionSummaryItem {
  id: string;
  title: string;
  scanCount: number;
  isQuickAuto?: boolean;
}

interface DesktopSessionRailProps {
  sessions: OmrSessionSummaryItem[];
  selectedSessionId: string | null;
  loadingSessions: boolean;
  onSelectSession: (id: string) => void;
  onCreateSession: () => void;
}

export const DesktopSessionRail: React.FC<DesktopSessionRailProps> = ({
  sessions,
  selectedSessionId,
  loadingSessions,
  onSelectSession,
  onCreateSession,
}) => {
  return (
    <aside className="sticky top-20 font-solaiman print:hidden">
      <div className="rounded-2xl border border-border/70 bg-card overflow-hidden">
        {/* Rail Header */}
        <div className="px-4 py-3 border-b border-border/60 bg-muted/20 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-foreground tracking-normal truncate">
            <FolderKanban className="h-4 w-4 text-primary shrink-0" />
            <span>মূল্যায়ন সেশন ({toBengaliDigits(sessions.length)})</span>
          </span>

          <button
            type="button"
            onClick={onCreateSession}
            className="h-7 px-2 rounded-lg bg-primary/10 hover:bg-primary hover:text-primary-foreground text-primary text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
            title="নতুন সেশন তৈরি করুন"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>নতুন</span>
          </button>
        </div>

        {/* Sessions List */}
        {loadingSessions ? (
          <div className="p-3 space-y-2 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-muted/60" />
            ))}
          </div>
        ) : sessions.length === 0 ? (
          <div className="p-5 text-center space-y-2">
            <p className="text-xs text-muted-foreground leading-relaxed">
              এখনো কোনো সেশন তৈরি হয়নি।
            </p>
            <button
              type="button"
              onClick={onCreateSession}
              className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              প্রথম সেশন তৈরি করুন
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-border/50 max-h-[calc(100vh-14rem)] overflow-y-auto">
            {sessions.map((session) => {
              const isSelected = session.id === selectedSessionId;
              return (
                <li key={session.id}>
                  <button
                    type="button"
                    onClick={() => onSelectSession(session.id)}
                    className={`w-full px-4 py-3 text-left transition-colors cursor-pointer flex items-start justify-between gap-2 relative ${
                      isSelected
                        ? "bg-primary/8 text-primary"
                        : "hover:bg-muted/30 text-foreground"
                    }`}
                  >
                    {isSelected && (
                      <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary" />
                    )}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p
                        className={`text-xs font-bold tracking-normal line-clamp-1 ${
                          isSelected ? "text-primary" : "text-foreground"
                        }`}
                      >
                        {session.title}
                      </p>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="tabular-nums">
                          {toBengaliDigits(session.scanCount)}টি খাতা
                        </span>
                        {session.isQuickAuto && (
                          <span className="inline-flex items-center gap-0.5 text-primary font-semibold">
                            · <Zap className="h-3 w-3" /> অটো
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
};
