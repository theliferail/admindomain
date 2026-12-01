"use client"

import { useCallback, useEffect, useState } from "react"
import { Clock, Mail, MapPin, Phone } from "lucide-react"
import { toast } from "sonner"

import { approveHospital } from "@/actions/hospitals/approvehospital"
import { getHospitalById } from "@/actions/hospitals/gethospitalbyid"
import type { Hospital } from "@/actions/hospitals/gethospitals"
import { rejectHospital } from "@/actions/hospitals/rejecthospital"
import { approveLab } from "@/actions/labs/approvelab"
import { getLabById, type Lab } from "@/actions/labs/getlabsbyid"
import { rejectLab } from "@/actions/labs/rejectlab"
import { approvePharmacy } from "@/actions/pharmacies/approvepharmacy"
import { getPharmacyById, type Pharmacy } from "@/actions/pharmacies/getpharmacybyid"
import { rejectPharmacy } from "@/actions/pharmacies/rejectpharmacy"

import {
  Card,
  DocumentGrid,
  FieldGrid,
  PageHeader,
  ProfileSummary,
  ReviewPanel,
  StatePanel,
  formatDate,
  humanize,
  yesNo,
  type DocumentItem,
  type FieldItem,
} from "./ReviewUI"

export type BusinessKind = "HOSPITAL" | "PHARMACY" | "LAB"

type BusinessRecord = Hospital | Pharmacy | Lab

type ApiResult = { message: string; data: BusinessRecord }

type BusinessView = {
  name: string
  subtitle: string
  email?: string
  phone?: string
  address?: string
  hours?: string
  affiliatedHospitalId?: string
  business: FieldItem[]
  contact: FieldItem[]
  person: FieldItem[]
  documents: DocumentItem[]
}

type KindConfig = {
  title: string
  noun: string
  personTitle: string
  load: (id: string) => Promise<ApiResult>
  approve: (id: string) => Promise<ApiResult>
  reject: (id: string, reason: string) => Promise<ApiResult>
  view: (record: BusinessRecord) => BusinessView
}

const joinAddress = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(", ") || undefined

const contactFields = (r: {
  emailAddress: string
  phoneNumber: string
  address: string
  lga: string
  state: string
  popularLandmark: string
}): FieldItem[] => [
  { label: "Email", value: r.emailAddress },
  { label: "Phone", value: r.phoneNumber },
  { label: "Address", value: r.address },
  { label: "LGA", value: r.lga },
  { label: "State", value: r.state },
  { label: "Popular landmark", value: r.popularLandmark },
]

const CONFIG: Record<BusinessKind, KindConfig> = {
  HOSPITAL: {
    title: "Hospital Application",
    noun: "hospital",
    personTitle: "Pharmacist in Charge",
    load: getHospitalById,
    approve: approveHospital,
    reject: (id, reason) => rejectHospital(id, { reason }),
    view: (record) => {
      const h = record as Hospital
      return {
        name: h.hospitalName,
        subtitle: [humanize(h.facilityType), "Hospital"].filter(Boolean).join(" "),
        email: h.emailAddress,
        phone: h.phoneNumber,
        address: joinAddress(h.address, h.lga, h.state),
        hours: h.businessOperationalHours,
        business: [
          { label: "Hospital name", value: h.hospitalName },
          { label: "Facility type", value: humanize(h.facilityType) },
          { label: "License number", value: h.licenseNumber },
          { label: "Business registration number", value: h.businessRegistrationNumber },
          { label: "Accreditation body", value: h.accreditationBody },
          { label: "Operational hours", value: h.businessOperationalHours },
        ],
        contact: [...contactFields(h), { label: "Emergency contact", value: h.emergencyContact }],
        person: [
          { label: "Name", value: h.pharmacistInChargeName },
          { label: "Phone", value: h.pharmacistInChargeNumber },
          { label: "Years of practice", value: h.pharmacistInChargeYearsOfPractice },
          { label: "License number", value: h.pharmacistInChargeLicenseNumber },
          { label: "Licensing body", value: h.pharmacistInChargeLicensingBody },
          { label: "Degree", value: h.pharmacistInChargeDegree },
          { label: "University", value: h.pharmacistInChargeUniversity },
        ],
        documents: [
          { label: "License", src: h.pharmacyLicenseImage },
          { label: "Proof of qualification", src: h.proofOfQualificationImage },
          { label: "Business permit", src: h.businessPermitImage },
        ],
      }
    },
  },

  PHARMACY: {
    title: "Pharmacy Application",
    noun: "pharmacy",
    personTitle: "Pharmacist in Charge",
    load: getPharmacyById,
    approve: approvePharmacy,
    reject: (id, reason) => rejectPharmacy(id, { reason }),
    view: (record) => {
      const p = record as Pharmacy
      return {
        name: p.pharmacyName,
        subtitle: "Pharmacy",
        email: p.emailAddress,
        phone: p.phoneNumber,
        address: joinAddress(p.address, p.lga, p.state),
        hours: p.businessOperationalHours,
        affiliatedHospitalId: p.hospitalId,
        business: [
          { label: "Pharmacy name", value: p.pharmacyName },
          { label: "License number", value: p.pharmacyLicenseNumber },
          { label: "Business registration number", value: p.businessRegistrationNumber },
          { label: "Operational hours", value: p.businessOperationalHours },
        ],
        contact: contactFields(p),
        person: [
          { label: "Name", value: p.pharmacistInChargeName },
          { label: "Phone", value: p.pharmacistInChargeNumber },
          { label: "Years of practice", value: p.pharmacistInChargeYearsOfPractice },
          { label: "License number", value: p.pharmacistInChargeLicenseNumber },
          { label: "Licensing body", value: p.pharmacistInChargeLicensingBody },
          { label: "Degree", value: p.pharmacistInChargeDegree },
          { label: "University", value: p.pharmacistInChargeUniversity },
        ],
        documents: [
          { label: "Pharmacy license", src: p.pharmacyLicenseImage },
          { label: "Proof of qualification", src: p.proofOfQualificationImage },
          { label: "Business permit", src: p.businessPermitImage },
        ],
      }
    },
  },

  LAB: {
    title: "Laboratory Application",
    noun: "laboratory",
    personTitle: "Person in Charge",
    load: getLabById,
    approve: approveLab,
    reject: (id, reason) => rejectLab(id, { reason }),
    view: (record) => {
      const l = record as Lab
      return {
        name: l.labName,
        subtitle: "Laboratory",
        email: l.emailAddress,
        phone: l.phoneNumber,
        address: joinAddress(l.address, l.lga, l.state),
        hours: l.businessOperationalHours,
        affiliatedHospitalId: l.hospitalId,
        business: [
          { label: "Laboratory name", value: l.labName },
          { label: "License number", value: l.labLicenseNumber },
          { label: "Business registration number", value: l.businessRegistrationNumber },
          { label: "Operational hours", value: l.businessOperationalHours },
        ],
        contact: contactFields(l),
        person: [
          { label: "Name", value: l.personInChargeName },
          { label: "Phone", value: l.personInChargeNumber },
          { label: "Years of practice", value: l.personInChargeYearsOfPractice },
          { label: "License number", value: l.personInChargeLicenseNumber },
          { label: "Licensing body", value: l.personInChargeLicensingBody },
          { label: "Degree", value: l.personInChargeDegree },
          { label: "University", value: l.personInChargeUniversity },
        ],
        documents: [
          { label: "Laboratory license", src: l.labLicenseImage },
          { label: "Proof of qualification", src: l.proofOfQualificationImage },
          { label: "Business permit", src: l.businessPermitImage },
        ],
      }
    },
  },
}

export default function BusinessApplication({ kind, id }: { kind: BusinessKind; id: string }) {
  const config = CONFIG[kind]

  const [record, setRecord] = useState<BusinessRecord | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [hospitalName, setHospitalName] = useState<string | null>(null)

  const applyLoad = useCallback((result: PromiseSettledResult<ApiResult>) => {
    if (result.status === "fulfilled") {
      setRecord(result.value.data)
      setLoadError(null)
    } else {
      setRecord(null)
      setLoadError(result.reason instanceof Error ? result.reason.message : "Failed to load details.")
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!id) return
    let cancelled = false
    Promise.allSettled([config.load(id)]).then(([result]) => {
      if (!cancelled) applyLoad(result)
    })
    return () => {
      cancelled = true
    }
  }, [id, config, applyLoad])

  const retry = () => {
    setLoading(true)
    setLoadError(null)
    void Promise.allSettled([config.load(id)]).then(([result]) => applyLoad(result))
  }

  const view = record ? config.view(record) : null
  const affiliatedHospitalId = view?.affiliatedHospitalId

  useEffect(() => {
    if (!affiliatedHospitalId) return
    getHospitalById(affiliatedHospitalId)
      .then((res) => setHospitalName(res.data.hospitalName))
      .catch(() => setHospitalName(null))
  }, [affiliatedHospitalId])

  const handleApprove = async () => {
    try {
      const res = await config.approve(id)
      setRecord((prev) => ({ ...(prev ?? {}), ...res.data }) as BusinessRecord)
      toast.success(res.message || `${view?.name ?? "Application"} approved.`)
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Unable to approve ${config.noun}.`)
      return false
    }
  }

  const handleReject = async (reason: string) => {
    try {
      const res = await config.reject(id, reason)
      setRecord((prev) => ({ ...(prev ?? {}), ...res.data }) as BusinessRecord)
      toast.success(res.message || `${view?.name ?? "Application"} rejected.`)
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Unable to reject ${config.noun}.`)
      return false
    }
  }

  if (loading) {
    return (
      <section className="flex flex-col gap-6">
        <PageHeader title={config.title} />
        <StatePanel title={`Loading ${config.noun} details…`} />
      </section>
    )
  }

  if (!record || !view) {
    return (
      <section className="flex flex-col gap-6">
        <PageHeader title={config.title} />
        <StatePanel
          title={loadError ?? `This ${config.noun} could not be found.`}
          description="Check your connection and try again."
          onRetry={retry}
        />
      </section>
    )
  }

  const business: FieldItem[] = affiliatedHospitalId
    ? [...view.business, { label: "Affiliated hospital", value: hospitalName ?? affiliatedHospitalId }]
    : view.business

  return (
    <section className="flex flex-col gap-6">
      <PageHeader title={config.title} />

      <ProfileSummary name={view.name} subtitle={view.subtitle} status={record.status}>
        {view.email && (
          <a href={`mailto:${view.email}`} className="inline-flex items-center gap-1.5 hover:text-[#1D4ED8]">
            <Mail className="h-4 w-4" />
            {view.email}
          </a>
        )}
        {view.phone && (
          <a href={`tel:${view.phone}`} className="inline-flex items-center gap-1.5 hover:text-[#1D4ED8]">
            <Phone className="h-4 w-4" />
            {view.phone}
          </a>
        )}
        {view.address && (
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4" />
            {view.address}
          </span>
        )}
        {view.hours && (
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4" />
            {view.hours}
          </span>
        )}
      </ProfileSummary>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <Card title="Business Information">
            <FieldGrid fields={business} />
          </Card>
          <Card title="Contact & Location">
            <FieldGrid fields={view.contact} />
          </Card>
          <Card title={config.personTitle}>
            <FieldGrid fields={view.person} />
          </Card>
          <Card title="Documents">
            <DocumentGrid documents={view.documents} />
          </Card>
        </div>

        <ReviewPanel
          subjectName={view.name}
          noun={config.noun}
          status={record.status}
          facts={[
            { label: "Agreed to terms", value: yesNo(record.agreeToTerms) },
            { label: "Consent to Liferail", value: yesNo(record.consentToLiferail) },
            { label: "Submitted", value: formatDate(record.createdAt) },
            { label: "Last updated", value: formatDate(record.updatedAt) },
          ]}
          reviewedAt={record.reviewedAt}
          rejectionReason={record.rejectionReason}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      </div>
    </section>
  )
}
