"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { ArrowLeft, Search } from "lucide-react"
import Image from "next/image"
import { useRouter } from "next/navigation"

import AdminLayout from "@modules/dashboard/layout/AdminLayout"
import DoctorCard from "@modules/dashboard/components/pages/Account/DoctorCard"
import { Button } from "@shared/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@shared/components/ui/dropdown-menu"
import { Input } from "@shared/components/ui/input"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@shared/components/ui/tabs"
import { fetchTotalUsers, type User } from "@/actions/users/totalusers"
import { fetchLabs } from "@/actions/labs/getlabs"
import { fetchHospitals, type Hospital } from "@/actions/hospitals/gethospitals"
import { fetchPharmacies } from "@/actions/pharmacies/getpharmacies"
import type { Lab } from "@/actions/labs/getlabsbyid"
import type { Pharmacy } from "@/actions/pharmacies/getpharmacybyid"
import {
  fetchOnboardingOrganizations,
  type Organization,
  type OrganizationType,
} from "@/actions/onboarding/getOrganizations"
import { linkOrganizations } from "@/actions/onboarding/linkOrganizations"

import mobilefilterIcon from "@/public/mobilefilterIcon.svg"

const STATUS_OPTIONS = ["ACTIVE", "PENDING", "INACTIVE", "SUSPENDED"] as const

type OrgType = "HOSPITAL" | "PHARMACY" | "LAB"

/** Tab order: Doctors first, then these. */
const ORG_TABS: {
  value: OrgType
  /** The matching `type` value on onboarding organisations. */
  onboardingType: OrganizationType
  label: string
  singular: string
  detailPath: string
}[] = [
  { value: "HOSPITAL", onboardingType: "HOSPITAL", label: "Hospitals", singular: "Hospital", detailPath: "/dashboard/hospital" },
  { value: "PHARMACY", onboardingType: "PHARMACY", label: "Pharmacies", singular: "Pharmacy", detailPath: "/dashboard/pharmacy" },
  { value: "LAB", onboardingType: "LABORATORY", label: "Laboratories", singular: "Laboratory", detailPath: "/dashboard/labs" },
]

type OrgRow = {
  id: string
  name: string
  email: string
  status: string
  type: string
  href: string
}

type OrgRecord = Omit<OrgRow, "type" | "href">

const linkedIdFor: Record<OrgType, (o: Organization) => string | undefined> = {
  HOSPITAL: (o) => o.hospitalId,
  PHARMACY: (o) => o.pharmacyId,
  LAB: (o) => o.labId,
}

function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[#DADBF7] bg-white py-12 text-center text-sm text-[#7A819F]">
      {children}
    </div>
  )
}

export default function Account() {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<Set<string>>(new Set())

  // Doctors state
  const [doctors, setDoctors] = useState<User[]>([])
  const [loadingDoctors, setLoadingDoctors] = useState(true)

  // Organisation state
  const [labs, setLabs] = useState<Lab[]>([])
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([])
  const [hospitals, setHospitals] = useState<Hospital[]>([])
  const [loadingOrgs, setLoadingOrgs] = useState(true)
  const [onboardingOrgs, setOnboardingOrgs] = useState<Organization[]>([])
  const [orgErrors, setOrgErrors] = useState<Partial<Record<OrgType, string>>>({})

  useEffect(() => {
    fetchTotalUsers()
      .then((response) => {
        setDoctors(response.data.filter((u) => u.userType === "DOCTOR"))
      })
      .catch(() => setDoctors([]))
      .finally(() => setLoadingDoctors(false))

    let completed = 0
    const checkDone = () => {
      completed++
      if (completed === 4) setLoadingOrgs(false)
    }

    const recordError = (type: OrgType) => (err: unknown) => {
      const message = err instanceof Error ? err.message : "Request failed."
      console.error(`[Account Mgmt] Failed to load ${type}:`, err)
      setOrgErrors((prev) => ({ ...prev, [type]: message }))
    }

    fetchLabs()
      .then((res) => setLabs(res.data ?? []))
      .catch(recordError("LAB"))
      .finally(checkDone)

    fetchPharmacies()
      .then((res) => setPharmacies(res.data ?? []))
      .catch(recordError("PHARMACY"))
      .finally(checkDone)

    fetchHospitals()
      .then((res) => setHospitals(res.data ?? []))
      .catch(recordError("HOSPITAL"))
      .finally(checkDone)

    // Invited organisations that may not have registered a hospital/pharmacy/lab yet.
    fetchOnboardingOrganizations()
      .then((res) => setOnboardingOrgs(res.data ?? []))
      .catch((err) => console.warn("[Account Mgmt] Failed to load onboarding organisations:", err))
      .finally(checkDone)
  }, [])

  const toggleStatus = (status: string) => {
    setStatusFilter((prev) => {
      const next = new Set(prev)
      if (next.has(status)) {
        next.delete(status)
      } else {
        next.add(status)
      }
      return next
    })
  }

  // "PENDING" also matches PENDING_APPROVAL / PENDING_ONBOARDING, and "ACTIVE" matches APPROVED.
  const matchesStatus = useCallback(
    (status: string) =>
      statusFilter.has(status) ||
      (statusFilter.has("PENDING") && status.startsWith("PENDING")) ||
      (statusFilter.has("ACTIVE") && status === "APPROVED"),
    [statusFilter],
  )

  // Filtered doctors
  const filteredDoctors = useMemo(() => {
    let filtered = doctors

    if (statusFilter.size > 0) {
      filtered = filtered.filter((u) => matchesStatus(u.status))
    }

    const q = query.trim().toLowerCase()
    if (q) {
      filtered = filtered.filter(
        (u) =>
          `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
          u.id.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q)
      )
    }

    return filtered
  }, [query, doctors, statusFilter, matchesStatus])

  // Onboarding organisations with their registered hospital/pharmacy/lab ID filled in.
  const linkedOrgs = useMemo(
    () => linkOrganizations(onboardingOrgs, { hospitals, pharmacies, labs }),
    [onboardingOrgs, hospitals, pharmacies, labs],
  )

  // Filtered organisations, one list per tab
  const orgRows = useMemo(() => {
    const q = query.trim().toLowerCase()

    const records: Record<OrgType, OrgRecord[]> = {
      HOSPITAL: hospitals.map((h) => ({ id: h.id, name: h.hospitalName, email: h.emailAddress, status: h.status })),
      PHARMACY: pharmacies.map((p) => ({ id: p.id, name: p.pharmacyName, email: p.emailAddress, status: p.status })),
      LAB: labs.map((l) => ({ id: l.id, name: l.labName, email: l.emailAddress, status: l.status })),
    }

    const build = ({ value: type, onboardingType, singular, detailPath }: (typeof ORG_TABS)[number]): OrgRow[] => {
      // Registered businesses from the hospital/pharmacy/laboratory services.
      const registered = records[type].map((r) => ({
        ...r,
        type: singular,
        href: `${detailPath}/${r.id}`,
      }))

      // Onboarding organisations that don't have a registered record (yet).
      const registeredIds = new Set(records[type].map((r) => r.id))
      const onboarding = linkedOrgs
        .filter((o) => o.type === onboardingType)
        .filter((o) => {
          const id = linkedIdFor[type](o)
          return !id || !registeredIds.has(id)
        })
        .map((o) => {
          const id = linkedIdFor[type](o)
          return {
            id: o.id,
            name: o.name,
            email: o.email,
            status: o.status,
            type: singular,
            href: id ? `${detailPath}/${id}` : "/dashboard/onboarding",
          }
        })

      return [...registered, ...onboarding].filter(
        (row) =>
          (statusFilter.size === 0 || matchesStatus(row.status)) &&
          (!q ||
            (row.name ?? "").toLowerCase().includes(q) ||
            row.id.toLowerCase().includes(q) ||
            (row.email ?? "").toLowerCase().includes(q)),
      )
    }

    return Object.fromEntries(ORG_TABS.map((tab) => [tab.value, build(tab)])) as Record<
      OrgType,
      OrgRow[]
    >
  }, [query, labs, pharmacies, hospitals, linkedOrgs, statusFilter, matchesStatus])

  const renderOrgTab = ({ value, label }: (typeof ORG_TABS)[number]) => {
    const rows = orgRows[value]
    const error = orgErrors[value]
    const name = label.toLowerCase()

    if (loadingOrgs) return <EmptyState>Loading {name}…</EmptyState>

    if (rows.length === 0 && error) {
      return (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-12 text-center text-sm text-red-600">
          Couldn&apos;t load {name}: {error}
        </div>
      )
    }

    if (rows.length === 0) return <EmptyState>No {name} found.</EmptyState>

    return (
      <div className="flex flex-col gap-3">
        {error && (
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Showing onboarding records only. Couldn&apos;t load registered {name}: {error}
          </p>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {rows.map((org) => (
            <DoctorCard
              key={org.id}
              name={org.name}
              code={org.id}
              userType={org.type}
              status={org.status}
              onView={() => router.push(org.href)}
            />
          ))}
        </div>
      </div>
    )
  }

  return (
    <AdminLayout>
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
              Account Management
            </h1>
          </div>

          <div className="flex w-full flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-xl">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A1A5C5]" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, email, or ID"
                className="h-11 rounded-lg border-[#DADBF7] pl-11 pr-4 text-sm text-[#2B2F4A] placeholder:text-[#A1A5C5]"
              />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  size="icon"
                  aria-label="Filter accounts by status"
                  className="relative h-11 w-11 rounded-lg bg-[#0954EB] shadow-[0_18px_40px_-30px_rgba(89,23,234,0.9)] transition hover:bg-[#3A0FC5]"
                >
                  <Image
                    src={mobilefilterIcon}
                    alt="Filter icon"
                    width={18}
                    height={18}
                    className="h-[18px] w-[18px]"
                  />
                  {statusFilter.size > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                      {statusFilter.size}
                    </span>
                  )}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Filter by status</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {STATUS_OPTIONS.map((status) => (
                  <DropdownMenuCheckboxItem
                    key={status}
                    checked={statusFilter.has(status)}
                    onCheckedChange={() => toggleStatus(status)}
                    className="capitalize"
                  >
                    {status.toLowerCase()}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <Tabs defaultValue="doctors">
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <TabsList className="w-max">
              <TabsTrigger value="doctors">
                Doctors ({filteredDoctors.length})
              </TabsTrigger>
              {ORG_TABS.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value}>
                  {tab.label} ({loadingOrgs ? "…" : orgRows[tab.value].length})
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {/* Doctors Tab */}
          <TabsContent value="doctors">
            {loadingDoctors ? (
              <EmptyState>Loading doctors…</EmptyState>
            ) : filteredDoctors.length === 0 ? (
              <EmptyState>No doctor accounts found.</EmptyState>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {filteredDoctors.map((user) => (
                  <DoctorCard
                    key={user.id}
                    name={`${user.firstName} ${user.lastName}`}
                    code={user.id}
                    userType={user.userType}
                    status={user.status}
                    onView={() => router.push(`/dashboard/account/${user.id}`)}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          {/* Hospitals, Pharmacies and Laboratories Tabs */}
          {ORG_TABS.map((tab) => (
            <TabsContent key={tab.value} value={tab.value}>
              {renderOrgTab(tab)}
            </TabsContent>
          ))}
        </Tabs>
      </section>
    </AdminLayout>
  )
}
