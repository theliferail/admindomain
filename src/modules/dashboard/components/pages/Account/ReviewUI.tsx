"use client"

import { useState } from "react"
import { ArrowLeft, CheckCircle, ExternalLink, FileText, XCircle } from "lucide-react"
import Image from "next/image"
import { useRouter } from "next/navigation"

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@shared/components/ui/alert-dialog"
import { Button } from "@shared/components/ui/button"
import { cn } from "@shared/lib/utils"

/* ---------- formatting ---------- */

export const humanize = (value?: string | null) =>
  value
    ? value
        .toLowerCase()
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ")
    : undefined

export const formatDate = (value?: string | null, withTime = false) => {
  if (!value) return undefined
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  })
}

export const yesNo = (value?: boolean) => (value === undefined ? undefined : value ? "Yes" : "No")

/* ---------- layout pieces ---------- */

const SHADOW = "shadow-[0_8px_24px_-16px_rgba(52,24,135,0.25)]"

export function PageHeader({ title }: { title: string }) {
  const router = useRouter()
  return (
    <div className="flex items-center gap-3">
      <Button
        type="button"
        variant="outline"
        onClick={() => router.back()}
        aria-label="Go back"
        className="flex items-center gap-2 px-4 py-2 text-base font-medium rounded-lg border-[#DADBF7] text-[#29196E] shadow-[0_10px_30px_-24px_rgba(9,84,235,0.5)] hover:bg-[#EEF2FF]"
      >
        <ArrowLeft className="h-5 w-5" />
        Back
      </Button>
      <h1 className="text-2xl font-semibold text-[#042362]">{title}</h1>
    </div>
  )
}

export function StatePanel({
  title,
  description,
  onRetry,
}: {
  title: string
  description?: string
  onRetry?: () => void
}) {
  return (
    <div className="flex h-64 flex-col items-center justify-center gap-3 rounded-xl border border-[#ECECFE] bg-white px-6 text-center">
      <p className="text-sm font-medium text-[#1E1E1E]">{title}</p>
      {description && <p className="text-xs text-[#7A819F]">{description}</p>}
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  )
}

const statusStyles: Record<string, string> = {
  PENDING_VERIFICATION: "border-amber-200 bg-amber-50 text-amber-700",
  PENDING_LICENSE: "border-amber-200 bg-amber-50 text-amber-700",
  PENDING_ONBOARDING: "border-amber-200 bg-amber-50 text-amber-700",
  PENDING_APPROVAL: "border-blue-200 bg-blue-50 text-blue-700",
  ACTIVE: "border-emerald-200 bg-emerald-50 text-emerald-700",
  APPROVED: "border-emerald-200 bg-emerald-50 text-emerald-700",
  SUSPENDED: "border-slate-200 bg-slate-100 text-slate-600",
  REJECTED: "border-red-200 bg-red-50 text-red-700",
  DECLINED: "border-red-200 bg-red-50 text-red-700",
  DELETED: "border-slate-200 bg-slate-100 text-slate-500",
}

export function StatusBadge({ status }: { status?: string }) {
  if (!status) return null
  return (
    <span
      className={cn(
        "rounded-full border px-2.5 py-0.5 text-xs font-medium",
        statusStyles[status] ?? "border-slate-200 bg-slate-100 text-slate-600",
      )}
    >
      {humanize(status)}
    </span>
  )
}

export function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={cn("rounded-xl border border-[#ECECFE] bg-white p-5 sm:p-6", SHADOW)}>
      <h2 className="mb-4 text-base font-semibold text-[#042362]">{title}</h2>
      {children}
    </section>
  )
}

export type FieldItem = { label: string; value?: string | number | null }

export function Field({ label, value }: FieldItem) {
  const empty = value === undefined || value === null || value === ""
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-[#7A819F]">{label}</dt>
      <dd className={cn("text-sm font-medium break-words", empty ? "text-[#B4B8CC]" : "text-[#1E1E1E]")}>
        {empty ? "Not provided" : value}
      </dd>
    </div>
  )
}

export function FieldGrid({ fields }: { fields: FieldItem[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
      {fields.map((field) => (
        <Field key={field.label} {...field} />
      ))}
    </dl>
  )
}

export type DocumentItem = { label: string; src?: string | null }

export function DocumentTile({ label, src }: DocumentItem) {
  if (!src) {
    return (
      <div className="flex flex-col gap-2">
        <span className="text-xs font-medium text-[#7A819F]">{label}</span>
        <div className="flex h-36 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[#DADBF7] bg-[#F9F9FF] text-xs text-[#7A819F]">
          <FileText className="h-5 w-5" />
          Not uploaded
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-medium text-[#7A819F]">{label}</span>
      <a
        href={src}
        target="_blank"
        rel="noopener noreferrer"
        className="group relative block h-36 overflow-hidden rounded-lg border border-[#E5E7F5] bg-[#F9F9FF]"
        aria-label={`Open ${label} in a new tab`}
      >
        <Image src={src} alt={label} fill unoptimized className="object-contain" />
        <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-black/55 py-1.5 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
          <ExternalLink className="h-3.5 w-3.5" />
          Open full size
        </span>
      </a>
    </div>
  )
}

export function DocumentGrid({ documents }: { documents: DocumentItem[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {documents.map((doc) => (
        <DocumentTile key={doc.label} {...doc} />
      ))}
    </div>
  )
}

/* ---------- review panel ---------- */

export type ReviewPanelProps = {
  /** Shown in dialogs, e.g. "Dr Ada Obi" or "St. Mary's Hospital". */
  subjectName: string
  /** Used in button labels, e.g. "application" → "Approve application". */
  noun: string
  status?: string
  facts: { label: string; value?: string }[]
  missingRequirements?: string[]
  reviewedAt?: string
  rejectionReason?: string
  /** Resolve to true on success so the dialog closes. */
  onApprove: () => Promise<boolean>
  onReject: (reason: string) => Promise<boolean>
}

export function ReviewPanel({
  subjectName,
  noun,
  status,
  facts,
  missingRequirements,
  reviewedAt,
  rejectionReason,
  onApprove,
  onReject,
}: ReviewPanelProps) {
  const [approveOpen, setApproveOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [reason, setReason] = useState("")
  const [approving, setApproving] = useState(false)
  const [rejecting, setRejecting] = useState(false)

  const busy = approving || rejecting
  const isApproved = status === "ACTIVE" || status === "APPROVED"
  const isRejected = status === "REJECTED"

  const approve = async () => {
    setApproving(true)
    const ok = await onApprove()
    setApproving(false)
    if (ok) setApproveOpen(false)
  }

  const reject = async () => {
    if (!reason.trim()) return
    setRejecting(true)
    const ok = await onReject(reason.trim())
    setRejecting(false)
    if (ok) {
      setRejectOpen(false)
      setReason("")
    }
  }

  return (
    <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:w-80 lg:shrink-0">
      <div className={cn("rounded-xl border border-[#ECECFE] bg-white p-5", SHADOW)}>
        <h2 className="text-base font-semibold text-[#042362]">Review {noun}</h2>
        <p className="mt-1 text-xs text-[#7A819F]">
          Check the details and documents before making a decision.
        </p>

        <dl className="mt-4 flex flex-col gap-3 border-t border-[#F0F1F8] pt-4 text-sm">
          {facts.map((fact) => (
            <div key={fact.label} className="flex justify-between gap-3">
              <dt className="text-[#7A819F]">{fact.label}</dt>
              <dd className="text-right font-medium text-[#1E1E1E]">{fact.value ?? "—"}</dd>
            </div>
          ))}
        </dl>

        {missingRequirements && missingRequirements.length > 0 && (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
            <p className="text-xs font-semibold text-amber-800">Missing requirements</p>
            <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-xs text-amber-800">
              {missingRequirements.map((item) => (
                <li key={item}>{humanize(item) ?? item}</li>
              ))}
            </ul>
          </div>
        )}

        {reviewedAt && (
          <div
            className={cn(
              "mt-4 rounded-lg border p-3 text-xs",
              isRejected ? "border-red-200 bg-red-50 text-red-800" : "border-slate-200 bg-slate-50 text-slate-700",
            )}
          >
            <p className="font-semibold">
              {isRejected ? "Rejected" : "Reviewed"} on {formatDate(reviewedAt, true)}
            </p>
            {isRejected && rejectionReason && <p className="mt-1">Reason: {rejectionReason}</p>}
          </div>
        )}

        <div className="mt-5 flex flex-col gap-3">
          <Button
            type="button"
            onClick={() => setApproveOpen(true)}
            disabled={isApproved || busy}
            className="h-11 w-full rounded-lg bg-[#5117EA] text-sm font-semibold text-white shadow-[0_14px_30px_-14px_rgba(81,23,234,0.65)] transition hover:bg-[#3A0FC5]"
          >
            <CheckCircle className="mr-2 h-4 w-4" />
            {isApproved ? "Approved" : `Approve ${noun}`}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setRejectOpen(true)}
            disabled={isRejected || busy}
            className="h-11 w-full rounded-lg border-red-400 text-sm font-semibold text-red-500 transition hover:bg-red-50 hover:text-red-600"
          >
            <XCircle className="mr-2 h-4 w-4" />
            {isRejected ? "Rejected" : `Reject ${noun}`}
          </Button>
        </div>
      </div>

      <AlertDialog
        open={approveOpen}
        onOpenChange={(open) => {
          if (!approving) setApproveOpen(open)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Approve {noun}?</AlertDialogTitle>
            <AlertDialogDescription>
              <span className="font-semibold">{subjectName}</span> will be approved and become active
              on Liferail.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button type="button" variant="outline" onClick={() => setApproveOpen(false)} disabled={approving}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void approve()}
              disabled={approving}
              className="bg-[#5117EA] text-white hover:bg-[#3A0FC5]"
            >
              {approving ? "Approving…" : "Approve"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={rejectOpen}
        onOpenChange={(open) => {
          if (rejecting) return
          setRejectOpen(open)
          if (!open) setReason("")
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject {noun}</AlertDialogTitle>
            <AlertDialogDescription>
              Give a reason for rejecting <span className="font-semibold">{subjectName}</span>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. License image is unreadable"
            rows={4}
            disabled={rejecting}
            aria-label="Reason for rejection"
            className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-sm text-[#1E1E1E] outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100 disabled:opacity-60"
          />
          <AlertDialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setRejectOpen(false)
                setReason("")
              }}
              disabled={rejecting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void reject()}
              disabled={rejecting || !reason.trim()}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {rejecting ? "Rejecting…" : "Reject"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </aside>
  )
}

/** Summary card at the top of a review page. */
export function ProfileSummary({
  name,
  subtitle,
  status,
  imageUrl,
  children,
}: {
  name: string
  subtitle?: string
  status?: string
  imageUrl?: string | null
  children?: React.ReactNode
}) {
  return (
    <div className={cn("flex flex-col gap-4 rounded-xl border border-[#ECECFE] bg-white p-5 sm:flex-row sm:items-center sm:p-6", SHADOW)}>
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full bg-[#E5E7F5]">
        {imageUrl ? (
          <Image src={imageUrl} alt={name} fill unoptimized className="object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-2xl font-semibold text-[#7A819F]">
            {name.charAt(0)}
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-semibold text-[#042362]">{name}</h2>
          <StatusBadge status={status} />
        </div>
        {subtitle && <p className="text-sm text-[#7A819F]">{subtitle}</p>}
        {children && (
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-[#5B5F79]">{children}</div>
        )}
      </div>
    </div>
  )
}
