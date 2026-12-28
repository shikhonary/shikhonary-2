import React, { useState, useRef, useEffect, useLayoutEffect } from "react";
import { RenderMath, toggleUnderlineInText } from "@workspace/ui/components/render-math";
import { useBuilderStore } from "../../../store/use-builder-store";
import {
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Bold,
  Pencil,
  RotateCcw,
} from "lucide-react";

export interface InlineEditableTextProps {
  text: string;
  itemKey: string;
  defaultStyle: any;
  className?: string;
  wrapperClassName?: string;
  isMath?: boolean;
  singleLine?: boolean;
  disableStyleToolbar?: boolean;
  renderContent?: (effectiveText: string) => React.ReactNode;
}

export const InlineEditableText = ({
  text,
  itemKey,
  defaultStyle,
  className = "",
  wrapperClassName = "relative group flex-1",
  isMath = false,
  singleLine = false,
  disableStyleToolbar = false,
  renderContent,
}: InlineEditableTextProps) => {
  const [isActive, setIsActive] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const setItemStyle = useBuilderStore((state) => state.setItemStyle);
  const setItemText = useBuilderStore((state) => state.setItemText);
  const clearItemText = useBuilderStore((state) => state.clearItemText);
  const itemStyles = useBuilderStore((state) => state.settings.itemStyles);
  const itemTexts = useBuilderStore((state) => state.settings.itemTexts);

  const hasTextOverride =
    itemTexts !== undefined &&
    Object.prototype.hasOwnProperty.call(itemTexts, itemKey) &&
    itemTexts[itemKey] !== undefined;
  const effectiveText: string = hasTextOverride ? (itemTexts![itemKey] ?? "") : (text ?? "");

  const [draft, setDraft] = useState(effectiveText);

  const toolbarRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const customStyle = itemStyles?.[itemKey] || {};
  const mergedStyle = { ...defaultStyle, ...customStyle };

  useEffect(() => {
    if (!isEditing) {
      setDraft(effectiveText);
    }
  }, [effectiveText, isEditing]);

  useEffect(() => {
    if (!isActive) return;
    const handleClick = (e: MouseEvent | TouchEvent) => {
      if (toolbarRef.current?.contains(e.target as Node)) return;
      if (textRef.current?.contains(e.target as Node)) return;
      setIsActive(false);
    };
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("touchstart", handleClick);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("touchstart", handleClick);
    };
  }, [isActive]);

  useLayoutEffect(() => {
    if (!isEditing || !textareaRef.current) return;
    const el = textareaRef.current;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [isEditing, draft]);

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      const el = textareaRef.current;
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    }
  }, [isEditing]);

  const toggleBold = () => {
    const isBold =
      mergedStyle.fontWeight === "bold" ||
      mergedStyle.fontWeight === 700 ||
      mergedStyle.fontWeight === 600;
    setItemStyle(itemKey, { fontWeight: isBold ? "normal" : "bold" });
  };

  const changeSize = (delta: number) => {
    const rawSize =
      typeof mergedStyle.fontSize === "number"
        ? mergedStyle.fontSize
        : parseFloat(String(mergedStyle.fontSize || 15)) || 15;
    const currentDisplay = Math.max(6, Math.round((rawSize - 2) * 100) / 100);
    const nextDisplay = Math.max(6, Math.min(36, Math.round((currentDisplay + delta) * 100) / 100));
    setItemStyle(itemKey, { fontSize: Math.round((nextDisplay + 2) * 100) / 100 });
  };

  const displayFontSize = Math.max(
    6,
    Math.round(
      (((typeof mergedStyle.fontSize === "number"
        ? mergedStyle.fontSize
        : parseFloat(String(mergedStyle.fontSize || 15)) || 15) - 2) *
        100)
    ) / 100
  );

  const changeAlign = (align: "left" | "center" | "right" | "justify") => {
    setItemStyle(itemKey, { textAlign: align });
  };

  const commitEdit = () => {
    setIsEditing(false);
    const original = text ?? "";
    if (draft === original) {
      if (hasTextOverride) {
        clearItemText(itemKey);
      }
    } else if (draft !== effectiveText) {
      setItemText(itemKey, draft);
    }
  };

  const cancelEdit = () => {
    setDraft(effectiveText);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      cancelEdit();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "u") {
      e.preventDefault();
      e.stopPropagation();
      const el = e.currentTarget;
      const start = el.selectionStart ?? draft.length;
      const end = el.selectionEnd ?? draft.length;
      const { nextValue, nextStart, nextEnd } = toggleUnderlineInText(draft, start, end);
      setDraft(nextValue);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.focus();
          textareaRef.current.setSelectionRange(nextStart, nextEnd);
        }
      });
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      commitEdit();
      return;
    }
    if (singleLine && e.key === "Enter") {
      e.preventDefault();
      e.stopPropagation();
      commitEdit();
    }
  };

  const computedTextStyle: React.CSSProperties = {
    fontSize:
      typeof mergedStyle.fontSize === "number"
        ? `${mergedStyle.fontSize}pt`
        : mergedStyle.fontSize,
    fontFamily: mergedStyle.fontFamily,
    lineHeight: mergedStyle.lineHeight,
    textAlign: mergedStyle.textAlign,
    fontWeight: mergedStyle.fontWeight,
  };

  return (
    <div className={wrapperClassName}>
      {!disableStyleToolbar && isActive && !isEditing && (
        <div
          ref={toolbarRef}
          onMouseDown={(e) => e.preventDefault()}
          className="absolute -top-10 left-0 bg-white border border-border shadow-md rounded-md flex items-center p-1 gap-1 z-50 print:hidden text-xs text-foreground"
        >
          <button
            type="button"
            onClick={() => changeAlign("left")}
            className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "left" ? "bg-primary/10 text-primary" : ""}`}
            title="Align Left"
          >
            <AlignLeft size={14} />
          </button>
          <button
            type="button"
            onClick={() => changeAlign("center")}
            className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "center" ? "bg-primary/10 text-primary" : ""}`}
            title="Align Center"
          >
            <AlignCenter size={14} />
          </button>
          <button
            type="button"
            onClick={() => changeAlign("right")}
            className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "right" ? "bg-primary/10 text-primary" : ""}`}
            title="Align Right"
          >
            <AlignRight size={14} />
          </button>
          <button
            type="button"
            onClick={() => changeAlign("justify")}
            className={`p-1 rounded hover:bg-muted ${mergedStyle.textAlign === "justify" ? "bg-primary/10 text-primary" : ""}`}
            title="Justify"
          >
            <AlignJustify size={14} />
          </button>

          <div className="w-px h-4 bg-border mx-1"></div>

          <button
            type="button"
            onClick={toggleBold}
            className={`p-1 rounded hover:bg-muted ${mergedStyle.fontWeight === "bold" || mergedStyle.fontWeight === 700 ? "bg-primary/10 text-primary" : ""}`}
            title="Toggle Bold"
          >
            <Bold size={14} />
          </button>

          <div className="w-px h-4 bg-border mx-1"></div>

          <button
            type="button"
            onClick={() => changeSize(-0.5)}
            className="p-1 px-2 rounded hover:bg-muted font-mono leading-none"
            title="Decrease Font Size (-0.5 pt)"
          >
            -
          </button>
          <span className="text-[10px] min-w-[2.2rem] text-center font-medium tabular-nums">
            {displayFontSize}pt
          </span>
          <button
            type="button"
            onClick={() => changeSize(0.5)}
            className="p-1 px-2 rounded hover:bg-muted font-mono leading-none"
            title="Increase Font Size (+0.5 pt)"
          >
            +
          </button>

          <div className="w-px h-4 bg-border mx-1"></div>

          <button
            type="button"
            onClick={() => {
              setIsActive(false);
              setDraft(effectiveText);
              setIsEditing(true);
            }}
            className="p-1 rounded hover:bg-muted text-primary"
            title="টেক্সট এডিট করুন"
          >
            <Pencil size={13} />
          </button>

          {hasTextOverride && (
            <>
              <div className="w-px h-4 bg-border mx-1"></div>
              <button
                type="button"
                onClick={() => clearItemText(itemKey)}
                className="p-1 rounded hover:bg-muted text-amber-600 hover:text-amber-700"
                title="মূল টেক্সটে ফিরে যান"
              >
                <RotateCcw size={13} />
              </button>
            </>
          )}
        </div>
      )}

      {isEditing ? (
        <textarea
          ref={textareaRef}
          value={draft}
          rows={1}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitEdit}
          onKeyDown={handleKeyDown}
          onClick={(e) => e.stopPropagation()}
          onDoubleClick={(e) => e.stopPropagation()}
          className={`w-full block resize-none overflow-hidden bg-background/95 ring-1 ring-primary/60 rounded-sm px-0.5 -mx-0.5 focus:outline-none ${className}`}
          style={computedTextStyle}
        />
      ) : (
        <div
          ref={textRef}
          onClick={() => {
            if (!disableStyleToolbar) setIsActive(true);
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            setIsActive(false);
            setDraft(effectiveText);
            setIsEditing(true);
          }}
          title={
            disableStyleToolbar
              ? "এডিট করতে ডাবল-ক্লিক করুন"
              : "স্টাইল করতে ক্লিক, এডিট করতে ডাবল-ক্লিক করুন"
          }
          className={`cursor-pointer transition-colors ${
            !disableStyleToolbar && isActive
              ? "bg-primary/5 ring-1 ring-primary/20 rounded-sm"
              : "hover:bg-muted/30 rounded-sm"
          } ${className}`}
          style={computedTextStyle}
        >
          {renderContent ? (
            renderContent(effectiveText)
          ) : (
            <RenderMath text={effectiveText} isMath={isMath} />
          )}
        </div>
      )}
    </div>
  );
};
