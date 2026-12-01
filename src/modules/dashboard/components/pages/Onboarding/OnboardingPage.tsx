"use client"

import { useState, useCallback, useEffect, useMemo } from "react"
import { CheckCircle, XCircle, ArrowLeft } from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import {
  fetchOnboardingOrganizations,
  type Organization,
  type OrganizationStatus,
  type OrganizationType,
} from "@/actions/onboarding/getOrganizations"
import { approveOrganization } from "@/actions/onboarding/approveOrganization"
import { linkOrganizations } from "@/actions/onboarding/linkOrganizations"
import { fetchHospitals } from "@/actions/hospitals/gethospitals"
import { fetchPharmacies } from "@/actions/pharmacies/getpharmacies"
import { fetchLabs } from "@/actions/labs/getlabs"
import { declineOrganization } from "@/actions/onboarding/declineOrganization"
import { approveHospital } from "@/actions/hospitals/approvehospital"
import { rejectHospital } from "@/actions/hospitals/rejecthospital"
import { approvePharmacy } from "@/actions/pharmacies/approvepharmacy"
import { rejectPharmacy } from "@/actions/pharmacies/rejectpharmacy"
import { approveLab } from "@/actions/labs/approvelab"
import { rejectLab } from "@/actions/labs/rejectlab"
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@shared/components/ui/alert-dialog"
import { Badge } from "@shared/components/ui/badge"
import { Button } from "@shared/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@shared/components/ui/table"
import { cn } from "@shared/lib/utils"
import BusinessDetailModal from "./BusinessDetailModal"

const TABS: { key: OrganizationType; label: string }[] = [
  { key: "HOSPITAL", label: "Hospital" },
  { key: "PHARMACY", label: "Pharmacy" },
  { key: "LABORATORY", label: "Laboratory" },
]

const statusLabel: Record<OrganizationStatus, string> = {
  PENDING_ONBOARDING: "Pending Onboarding",
  PENDING_APPROVAL: "Pending Approval",
  ACTIVE: "Active",
  DECLINED: "Declined",
  SUSPENDED: "Suspended",
  DELETED: "Deleted",
}

const statusStyles: Record<OrganizationStatus, string> = {
  PENDING_ONBOARDING: "bg-amber-100 text-amber-700 border-amber-200",
  PENDING_APPROVAL: "bg-blue-100 text-blue-700 border-blue-200",
  ACTIVE: "bg-emerald-100 text-emerald-700 border-emerald-200",
  DECLINED: "bg-red-100 text-red-700 border-red-200",
  SUSPENDED: "bg-slate-100 text-slate-600 border-slate-200",
  DELETED: "bg-slate-100 text-slate-500 border-slate-200",
}

/** The registered hospital/pharmacy/lab record this organisation is linked to, if any. */
const businessIdFor = (org: Organization) =>
  org.type === "HOSPITAL" ? org.hospitalId : org.type === "PHARMACY" ? org.pharmacyId : org.labId

const nothingToReviewMessage = (org: Organization) => {
  const kind = org.type.toLowerCase()
  return org.status === "PENDING_ONBOARDING"
    ? `${org.name} hasn't completed onboarding yet, so there's nothing to review.`
    : `No registered ${kind} record was found for ${org.name} (onboarding status: ${org.status}). ` +
        `The ${kind} must register before it can be approved or rejected.`
}

/**
 * A linked business is approved/rejected in its own service (hospital, pharmacy or
 * laboratory). Organisations without one fall back to the onboarding endpoints.
 */
const reviewActions: Record<
  OrganizationType,
  {
    approve: (id: string) => Promise<{ message: string }>
    reject: (id: string, reason: string) => Promise<{ message: string }>
  }
> = {
  HOSPITAL: { approve: approveHospital, reject: (id, reason) => rejectHospital(id, { reason }) },
  PHARMACY: { approve: approvePharmacy, reject: (id, reason) => rejectPharmacy(id, { reason }) },
  LABORATORY: { approve: approveLab, reject: (id, reason) => rejectLab(id, { reason }) },
}

export default function OnboardingPage() {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<OrganizationType>("HOSPITAL")
  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null)
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [actionOrgId, setActionOrgId] = useState<string | null>(null)

  const [rejectTarget, setRejectTarget] = useState<Organization | null>(null)
  const [reason, setReason] = useState("")

  // Organisations plus the registered businesses used to link them (see linkOrganizations).
  const fetchAll = useCallback(
    () =>
      Promise.allSettled([
        fetchOnboardingOrganizations(),
        fetchHospitals(),
        fetchPharmacies(),
        fetchLabs(),
      ]),
    [],
  )

  const applyOrganizations = useCallback(
    ([orgs, hospitals, pharmacies, labs]: Awaited<ReturnType<typeof fetchAll>>) => {
      if (orgs.status === "fulfilled") {
        const businesses = {
          hospitals: hospitals.status === "fulfilled" ? hospitals.value.data ?? [] : [],
          pharmacies: pharmacies.status === "fulfilled" ? pharmacies.value.data ?? [] : [],
          labs: labs.status === "fulfilled" ? labs.value.data ?? [] : [],
        }
        const linked = linkOrganizations(orgs.value.data ?? [], businesses)
        setOrganizations(linked)
        setError(null)
      } else {
        setError(orgs.reason instanceof Error ? orgs.reason.message : "Failed to load organizations.")
      }
      setLoading(false)
    },
    [],
  )

  const reload = useCallback(() => fetchAll().then(applyOrganizations), [fetchAll, applyOrganizations])

  useEffect(() => {
    let cancelled = false
    fetchAll().then((results) => {
      if (!cancelled) applyOrganizations(results)
    })
    return () => {
      cancelled = true
    }
  }, [fetchAll, applyOrganizations])

  const currentData = useMemo(
    () => organizations.filter((org) => org.type === activeTab),
    [organizations, activeTab],
  )

  const handleApprove = useCallback(
    async (org: Organization) => {
      const businessId = businessIdFor(org)
      if (!businessId && org.status !== "PENDING_APPROVAL") {
        toast.info(nothingToReviewMessage(org))
        return false
      }
      setActionOrgId(org.id)
      try {
        const res = businessId
          ? await reviewActions[org.type].approve(businessId)
          : await approveOrganization(org.id)
        toast.success(res.message || `${org.name} approved successfully.`)
        await reload()
        return true
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Unable to approve organization.")
        return false
      } finally {
        setActionOrgId(null)
      }
    },
    [reload],
  )

  const openReject = (org: Organization) => {
    if (!businessIdFor(org) && org.status !== "PENDING_APPROVAL") {
      toast.info(nothingToReviewMessage(org))
      return
    }
    setRejectTarget(org)
  }

  const handleReject = async () => {
    const org = rejectTarget
    if (!org || !reason.trim()) return
    const businessId = businessIdFor(org)
    setActionOrgId(org.id)
    try {
      const res = businessId
        ? await reviewActions[org.type].reject(businessId, reason)
        : await declineOrganization(org.id, { reason })
      toast.success(res.message || `${org.name} rejected.`)
      setRejectTarget(null)
      setReason("")
      await reload()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to reject organization.")
    } finally {
      setActionOrgId(null)
    }
  }

  const handleStatusClick = useCallback((org: Organization) => {
    const businessId = businessIdFor(org)

    if (businessId) {
      setSelectedOrg(org)
      setSelectedBusinessId(businessId)
      setModalOpen(true)
    } else {
      toast.error(`${org.name} hasn't registered its ${org.type.toLowerCase()} details yet.`)
    }
  }, [])

  const closeModal = () => {
    setModalOpen(false)
    setSelectedOrg(null)
    setSelectedBusinessId(null)
  }

  const rejecting = !!rejectTarget && actionOrgId === rejectTarget.id

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-4">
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
          <h1 className="text-2xl font-semibold text-[#042362]">
            Onboarding Management
          </h1>
        </div>
      </header>

      <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 w-fit">
        {TABS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={cn(
              "rounded-md px-5 py-2 text-sm font-medium transition-all",
              activeTab === key
                ? "bg-[#1D4ED8] text-white shadow-sm"
                : "text-slate-500 hover:bg-white hover:text-slate-700"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Business Name
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Email Address
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Phone Number
              </TableHead>
              <TableHead className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Status
              </TableHead>
              <TableHead className="text-center text-xs font-semibold uppercase tracking-wider text-slate-500">
                Actions
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={5} className="py-12 text-center text-sm text-slate-500">
                  Loading organizations…
                </TableCell>
              </TableRow>
            ) : error ? (
              <TableRow>
                <TableCell colSpan={5} className="py-12 text-center text-sm text-red-500">
                  {error}
                </TableCell>
              </TableRow>
            ) : currentData.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-12 text-center text-sm text-slate-400">
                  No businesses found.
                </TableCell>
              </TableRow>
            ) : (
              currentData.map((org) => {
                const busy = actionOrgId === org.id
                return (
                  <TableRow key={org.id}>
                    <TableCell className="font-medium text-slate-800">{org.name}</TableCell>
                    <TableCell className="text-slate-600">{org.email}</TableCell>
                    <TableCell className="text-slate-600">{org.phone}</TableCell>
                    <TableCell>
                      <button
                        type="button"
                        onClick={() => handleStatusClick(org)}
                        className="cursor-pointer"
                      >
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-xs hover:ring-2 hover:ring-[#1D4ED8]/30 transition-shadow",
                            statusStyles[org.status],
                          )}
                        >
                          {statusLabel[org.status] ?? org.status}
                        </Badge>
                      </button>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleApprove(org)}
                          disabled={busy}
                          aria-label={`Approve ${org.name}`}
                          title="Approve"
                          className="rounded-md p-1.5 text-emerald-600 transition-colors hover:bg-emerald-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <CheckCircle className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openReject(org)}
                          disabled={busy}
                          aria-label={`Reject ${org.name}`}
                          title="Reject"
                          className="rounded-md p-1.5 text-red-600 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <XCircle className="h-5 w-5" />
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      {selectedOrg && selectedBusinessId && (
        <BusinessDetailModal
          open={modalOpen}
          onClose={closeModal}
          businessId={selectedBusinessId}
          businessType={selectedOrg.type}
          actionLoading={actionOrgId === selectedOrg.id}
          onApprove={() => handleApprove(selectedOrg)}
          onReject={() => {
            // Close the side panel, then ask for a reason.
            setRejectTarget(selectedOrg)
            return true
          }}
        />
      )}

      <AlertDialog
        open={!!rejectTarget}
        onOpenChange={(open) => {
          if (rejecting) return
          if (!open) {
            setRejectTarget(null)
            setReason("")
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject {rejectTarget?.type.toLowerCase()}</AlertDialogTitle>
            <AlertDialogDescription>
              Give a reason for rejecting <span className="font-semibold">{rejectTarget?.name}</span>.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Business permit image is unreadable"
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
                setRejectTarget(null)
                setReason("")
              }}
              disabled={rejecting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => void handleReject()}
              disabled={rejecting || !reason.trim()}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {rejecting ? "Rejecting…" : "Reject"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
