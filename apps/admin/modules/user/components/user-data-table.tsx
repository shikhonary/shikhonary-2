"use client"

import Link from "next/link"
import { MODULE_KEYS, toBengaliDigits } from "@workspace/utils"
import { PermissionGate } from "@/components/shared/permission-gate"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@workspace/ui/components/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { MoreVertical, Pen, Trash, User as UserIcon, CheckCircle2, Clock, ShieldAlert, Shield } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@workspace/ui/components/select"
import { Avatar, AvatarFallback, AvatarImage } from "@workspace/ui/components/avatar"
import { DataTablePagination } from "@/components/shared/data-table-pagination"
import { DataTableEmptyState } from "@/components/shared/data-table-empty-state"
import { useRouter } from "next/navigation"

export interface UserItem {
  id: string
  name: string | null
  email: string | null
  image: string | null
  emailVerified: boolean
  phoneNumber: string | null
  phoneNumberVerified: boolean
  createdAt: string | Date
  updatedAt: string | Date
  roles: Array<{
    id: string
    name: string
    description: string | null
  }>
}

interface UserDataTableProps {
  items: UserItem[]
  isLoading: boolean
  isError: boolean
  isDeleting: boolean
  onEdit?: (item: UserItem) => void
  onChangeRole?: (item: UserItem) => void
  onDelete: (id: string, name: string) => void
  currentPage: number
  itemsPerPage: number
  totalItems: number
  totalPages: number
  onPageChange: (page: number) => void
  onLimitChange?: (limit: number) => void
}

export function UserDataTable({
  items,
  isLoading,
  isError,
  isDeleting,
  onEdit,
  onChangeRole,
  onDelete,
  currentPage,
  itemsPerPage,
  totalItems,
  totalPages,
  onPageChange,
  onLimitChange,
}: UserDataTableProps) {
  const router = useRouter()
  const displayStart = totalItems > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0
  const displayEnd = Math.min(currentPage * itemsPerPage, totalItems)

  const getRoleBadgeClass = (roleName: string) => {
    switch (roleName.toUpperCase()) {
      case "SUPER_ADMIN":
        return "bg-red-500/10 text-red-600 border-red-500/20"
      case "ADMIN":
        return "bg-amber-500/10 text-amber-600 border-amber-500/20"
      case "TEACHER":
        return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
      case "STUDENT":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20"
      default:
        return "bg-muted text-muted-foreground"
    }
  }

  const getInitials = (name?: string | null, email?: string | null) => {
    if (name) {
      return name.slice(0, 2).toUpperCase()
    }
    if (email) {
      return email.slice(0, 2).toUpperCase()
    }
    return "US"
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-xs">
      {isLoading ? (
        <div className="p-4 md:p-12">
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-28 w-full rounded-xl bg-muted animate-pulse" />
            ))}
          </div>
          <div className="hidden md:flex items-center justify-center p-8 text-muted-foreground">
            <span className="material-symbols-outlined animate-spin text-3xl text-primary">
              progress_activity
            </span>
            <span className="ml-3 ">ব্যবহারকারী লোড হচ্ছে...</span>
          </div>
        </div>
      ) : isError ? (
        <div className="p-8 text-center text-destructive">
          <span className="material-symbols-outlined text-4xl">error</span>
          <p className="mt-2  font-medium">ব্যবহারকারীর তালিকা লোড করা সম্ভব হয়নি।</p>
        </div>
      ) : items.length === 0 ? (
        <Table>
          <TableBody>
            <DataTableEmptyState
              columns={1}
              icon={UserIcon}
              title="কোনো ব্যবহারকারী পাওয়া যায়নি"
              description="শুরু করতে আপনার প্রথম প্রাতিষ্ঠানিক ব্যবহারকারী তৈরি বা আমন্ত্রণ করুন।"
              actionLabel="নতুন ব্যবহারকারী তৈরি করুন"
              onAction={() => router.push("/users/create")}
            />
          </TableBody>
        </Table>
      ) : (
        <div>
          {/* Mobile Card List View (< md) */}
          <div className="grid grid-cols-1 gap-3 p-3 sm:p-4 md:hidden">
            {items.map((item) => (
              <div
                key={item.id}
                className="group relative flex flex-col gap-3 rounded-xl border border-border/60 bg-muted/40 p-4 transition-all duration-200 hover:border-primary/30 hover:shadow-sm"
              >
                {/* Header Row: Avatar + Info + Actions */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <Avatar className="w-10 h-10 size-10 rounded-full border border-border/60 shrink-0">
                      {item.image && <AvatarImage src={item.image} alt={item.name ?? ""} className="object-cover" />}
                      <AvatarFallback className="w-full h-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                        {getInitials(item.name, item.email)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <h4 className="font-headline text-sm font-extrabold text-foreground truncate">
                        {item.name || "নামবিহীন ব্যবহারকারী"}
                      </h4>
                      <p className="text-xs text-outline font-mono truncate">{item.email || "ইমেইল নেই"}</p>
                      {item.phoneNumber && (
                        <p className="text-[11px] text-outline/80 font-mono mt-0.5">{item.phoneNumber}</p>
                      )}
                    </div>
                  </div>

                  {/* Actions Dropdown */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="rounded-lg p-2 text-muted-foreground hover:bg-muted cursor-pointer h-8 w-8 shrink-0 animate-none transition-none"
                        title="Actions"
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-white border border-border/80 shadow-md rounded-xl p-1.5 min-w-[140px]">
                      <PermissionGate module={MODULE_KEYS.USER} action="update">
                        <DropdownMenuItem
                          onClick={() => onEdit?.(item)}
                          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                        >
                          <Pen className="h-3.5 w-3.5" />
                          <span>সম্পাদনা</span>
                        </DropdownMenuItem>
                      </PermissionGate>
                      <PermissionGate module={MODULE_KEYS.USER} action="manage">
                        <DropdownMenuItem
                          onClick={() => onChangeRole?.(item)}
                          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                        >
                          <Shield className="h-3.5 w-3.5" />
                          <span>রোল পরিবর্তন</span>
                        </DropdownMenuItem>
                      </PermissionGate>
                      <PermissionGate module={MODULE_KEYS.USER} action="delete">
                        <DropdownMenuItem
                          variant="destructive"
                          onClick={() => onDelete(item.id, item.name || item.email || "User")}
                          disabled={isDeleting}
                          className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-destructive hover:bg-error-container/20"
                        >
                          <Trash className="h-3.5 w-3.5" />
                          <span>মুছুন</span>
                        </DropdownMenuItem>
                      </PermissionGate>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {/* Roles and Status Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-1">
                    {item.roles.length > 0 ? (
                      item.roles.map((role) => (
                        <Badge
                          key={role.id}
                          className={`rounded-full px-2 py-0.5  text-[9px] font-bold uppercase border shadow-none ${getRoleBadgeClass(
                            role.name
                          )}`}
                        >
                          {role.name}
                        </Badge>
                      ))
                    ) : (
                      <Badge className="bg-muted text-muted-foreground rounded-full px-2 py-0.5  text-[9px] font-bold uppercase border-0">
                        রোল নেই
                      </Badge>
                    )}
                  </div>
                  <div>
                    {item.emailVerified || item.phoneNumberVerified ? (
                      <Badge className="bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 shadow-none px-2 py-0.5 text-[9px] uppercase font-bold rounded-full">
                        যাচাইকৃত
                      </Badge>
                    ) : (
                      <Badge className="bg-amber-500/10 text-amber-600 border border-amber-500/20 shadow-none px-2 py-0.5 text-[9px] uppercase font-bold rounded-full">
                        অপেক্ষমাণ
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Card Footer Info */}
                <div className="flex items-center justify-between border-t border-border/80/20 pt-2.5 text-[11px] text-outline">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      যুক্ত হয়েছেন: {new Date(item.createdAt).toLocaleDateString("bn-BD", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                  <span className="text-[10px] text-outline/80 font-mono">
                    ID: {item.id.slice(0, 8)}...
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View (>= md) */}
          <div className="hidden md:block">
            <Table className="w-full text-left ">
              <TableHeader className="bg-muted/40 border-b border-border/80">
                <TableRow className="border-b border-border/80 bg-muted/40 hover:bg-muted/40">
                  <TableHead className="px-6 py-4  font-semibold tracking-wider text-outline uppercase h-auto">
                    ব্যবহারকারীর তথ্য
                  </TableHead>
                  <TableHead className="px-6 py-4  font-semibold tracking-wider text-outline uppercase h-auto">
                    নির্ধারিত রোল
                  </TableHead>
                  <TableHead className="px-6 py-4  font-semibold tracking-wider text-outline uppercase h-auto">
                    অবস্থা
                  </TableHead>
                  <TableHead className="px-6 py-4  font-semibold tracking-wider text-outline uppercase h-auto">
                    যোগদানের তারিখ
                  </TableHead>
                  <TableHead className="px-6 py-4 text-right  font-semibold tracking-wider text-outline uppercase h-auto">
                    অ্যাকশন
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-outline-variant/30">
                {items.map((item) => (
                  <TableRow
                    key={item.id}
                    className="hover:bg-muted/40 transition-all duration-200 ease-in-out group border-b border-border/60"
                  >
                    {/* User profile details */}
                    <TableCell className="py-4 group-hover:py-5 px-6 transition-all duration-200 ease-in-out">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-10 h-10 size-10 rounded-full border border-border/60 shrink-0">
                          {item.image && <AvatarImage src={item.image} alt={item.name ?? ""} className="object-cover" />}
                          <AvatarFallback className="w-full h-full bg-primary/10 text-primary flex items-center justify-center font-bold text-sm">
                            {getInitials(item.name, item.email)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <p className="font-headline text-sm font-bold text-foreground truncate">
                            {item.name || "নামবিহীন ব্যবহারকারী"}
                          </p>
                          <p className="text-xs text-outline font-mono truncate">{item.email || "ইমেইল নেই"}</p>
                          {item.phoneNumber && (
                            <p className="text-[11px] text-outline font-mono mt-0.5">{item.phoneNumber}</p>
                          )}
                        </div>
                      </div>
                    </TableCell>

                    {/* Roles Badges */}
                    <TableCell className="py-4 group-hover:py-5 px-6 transition-all duration-200 ease-in-out">
                      <div className="flex flex-wrap gap-1.5 max-w-[240px]">
                        {item.roles.length > 0 ? (
                          item.roles.map((role) => (
                            <Badge
                              key={role.id}
                              className={`rounded-full px-2.5 py-0.5  text-[10px] font-bold uppercase border shadow-none ${getRoleBadgeClass(
                                role.name
                              )}`}
                            >
                              {role.name}
                            </Badge>
                          ))
                        ) : (
                          <Badge className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5  text-[10px] font-bold uppercase border shadow-none">
                            রোল নেই
                          </Badge>
                        )}
                      </div>
                    </TableCell>

                    {/* Status Badge */}
                    <TableCell className="py-4 group-hover:py-5 px-6 transition-all duration-200 ease-in-out">
                      {item.emailVerified || item.phoneNumberVerified ? (
                        <div className="flex items-center gap-1.5 text-emerald-600">
                          <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />
                          <span className=" text-xs font-semibold uppercase">যাচাইকৃত</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-amber-600">
                          <Clock className="h-4.5 w-4.5 shrink-0" />
                          <span className=" text-xs font-semibold uppercase">অপেক্ষমাণ</span>
                        </div>
                      )}
                    </TableCell>

                    {/* Joined Date */}
                    <TableCell className="py-4 group-hover:py-5 px-6 transition-all duration-200 ease-in-out">
                      <div className="flex flex-col">
                        <span className=" text-xs text-foreground">
                          {new Date(item.createdAt).toLocaleDateString("bn-BD", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                        <span className="text-[10px] text-outline">
                          যোগদান
                        </span>
                      </div>
                    </TableCell>

                    {/* Actions Dropdown */}
                    <TableCell className="py-4 group-hover:py-5 px-6 text-right transition-all duration-200 ease-in-out">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="rounded-lg p-2 text-muted-foreground hover:bg-muted cursor-pointer h-auto w-auto"
                            title="অ্যাকশন"
                          >
                            <MoreVertical />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="bg-white border border-border/80 shadow-md rounded-xl p-1.5 min-w-[140px]">
                          <PermissionGate module={MODULE_KEYS.USER} action="update">
                            <DropdownMenuItem
                              onClick={() => onEdit?.(item)}
                              className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                            >
                              <Pen className="h-3.5 w-3.5" />
                              <span>সম্পাদনা</span>
                            </DropdownMenuItem>
                          </PermissionGate>
                          <PermissionGate module={MODULE_KEYS.USER} action="manage">
                            <DropdownMenuItem
                              onClick={() => onChangeRole?.(item)}
                              className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-foreground hover:bg-muted"
                            >
                              <Shield className="h-3.5 w-3.5" />
                              <span>রোল পরিবর্তন</span>
                            </DropdownMenuItem>
                          </PermissionGate>
                          <PermissionGate module={MODULE_KEYS.USER} action="delete">
                            <DropdownMenuItem
                              variant="destructive"
                              onClick={() => onDelete(item.id, item.name || item.email || "User")}
                              disabled={isDeleting}
                              className="cursor-pointer gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-destructive hover:bg-error-container/20"
                            >
                              <Trash className="h-3.5 w-3.5" />
                              <span>মুছুন</span>
                            </DropdownMenuItem>
                          </PermissionGate>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Table Footer / Pagination */}
          {totalItems > 0 && (
            <DataTablePagination
              page={currentPage}
              limit={itemsPerPage}
              totalItems={totalItems}
              onPageChange={onPageChange}
              onLimitChange={onLimitChange}
              entityName="জন ব্যবহারকারী"
            />
          )}
        </div>
      )}
    </div>
  )
}
