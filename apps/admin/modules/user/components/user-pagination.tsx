"use client"

import { Button } from "@workspace/ui/components/button"
import { toBengaliDigits } from "@workspace/utils"

interface UserPaginationProps {
  currentPage: number
  totalPages: number
  startIndex: number
  endIndex: number
  totalItems: number
  onPageChange: (page: number) => void
}

export function UserPagination({
  currentPage,
  totalPages,
  startIndex,
  endIndex,
  totalItems,
  onPageChange,
}: UserPaginationProps) {
  if (totalItems === 0) return null

  return (
    <div className="px-6 py-4 border-t border-border/80 flex flex-col sm:flex-row items-center justify-between gap-4 bg-card rounded-b-2xl">
      <p className=" text-[14px] text-outline">
        মোট <span className="font-semibold text-foreground">{toBengaliDigits(String(totalItems))}</span> জন ব্যবহারকারীর মধ্যে{" "}
        <span className="font-semibold text-foreground">
          {toBengaliDigits(`${startIndex} - ${endIndex}`)}
        </span>{" "}
        দেখানো হচ্ছে
      </p>

      <div className="flex gap-2 items-center">
        <Button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          type="button"
          className="p-2 h-auto border border-border/80 rounded-lg text-outline hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer bg-transparent normal-case shadow-none"
        >
          <span className="material-symbols-outlined text-[20px]" data-icon="chevron_left">
            chevron_left
          </span>
        </Button>

        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
          <Button
            key={page}
            onClick={() => onPageChange(page)}
            type="button"
            className={`px-4 py-2 h-auto rounded-lg  font-medium text-[14px] transition-colors cursor-pointer border-0 normal-case shadow-none ${page === currentPage
                ? "bg-indigo-600 text-white"
                : "hover:bg-muted text-foreground bg-transparent"
              }`}
          >
            {toBengaliDigits(String(page))}
          </Button>
        ))}

        <Button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          type="button"
          className="p-2 h-auto border border-border/80 rounded-lg text-outline hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer bg-transparent normal-case shadow-none"
        >
          <span className="material-symbols-outlined text-[20px]" data-icon="chevron_right">
            chevron_right
          </span>
        </Button>
      </div>
    </div>
  )
}
