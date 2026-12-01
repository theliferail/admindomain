"use client"

import { useCallback, useEffect, useState } from "react"
import { Mail, Phone } from "lucide-react"
import { toast } from "sonner"

import { approveDoctor, type Doctor } from "@/actions/doctors/approveDoctor"
import { fetchDoctorByUserId } from "@/actions/doctors/getDoctors"
import { rejectDoctor } from "@/actions/doctors/rejectDoctor"
import { getHospitalById } from "@/actions/hospitals/gethospitalbyid"
import { fetchUserById } from "@/actions/users/usersbyid"
import type { User } from "@/actions/users/totalusers"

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
} from "./ReviewUI"

export interface DoctorApplicationProps {
  /** RBAC user ID from the Account Mgmt list. */
  userId: string
}

export default function DoctorApplication({ userId }: DoctorApplicationProps) {
  const [user, setUser] = useState<User | null>(null)
  const [doctor, setDoctor] = useState<Doctor | null>(null)
  const [hospitalName, setHospitalName] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const fetchDetails = useCallback(
    () => Promise.allSettled([fetchUserById(userId), fetchDoctorByUserId(userId)]),
    [userId],
  )

  const applyDetails = useCallback(
    ([userResult, doctorResult]: Awaited<ReturnType<typeof fetchDetails>>) => {
      setUser(userResult.status === "fulfilled" ? userResult.value.data : null)

      if (doctorResult.status === "rejected") {
        setDoctor(null)
        setLoadError(
          doctorResult.reason instanceof Error
            ? doctorResult.reason.message
            : "Unable to load this doctor's profile.",
        )
      } else {
        setDoctor(doctorResult.value)
        setLoadError(null)
      }

      setLoading(false)
    },
    [],
  )

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    fetchDetails().then((results) => {
      if (!cancelled) applyDetails(results)
    })
    return () => {
      cancelled = true
    }
  }, [userId, fetchDetails, applyDetails])

  const load = () => {
    setLoading(true)
    setLoadError(null)
    void fetchDetails().then(applyDetails)
  }

  useEffect(() => {
    const hospitalId = doctor?.affiliateHospital
    if (!hospitalId) return
    getHospitalById(hospitalId)
      .then((res) => setHospitalName(res.data.hospitalName))
      .catch(() => setHospitalName(null))
  }, [doctor?.affiliateHospital])

  const handleApprove = async () => {
    if (!doctor) return false
    try {
      const res = await approveDoctor(doctor.id)
      setDoctor((prev) => (prev ? { ...prev, ...res.data } : res.data))
      toast.success(res.message || "Application approved.")
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to approve doctor.")
      return false
    }
  }

  const handleReject = async (reason: string) => {
    if (!doctor) return false
    try {
      const res = await rejectDoctor(doctor.id, { reason })
      setDoctor((prev) => (prev ? { ...prev, ...res.data } : res.data))
      toast.success(res.message || "Application rejected.")
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to reject doctor.")
      return false
    }
  }

  const fullName =
    [doctor?.firstName, doctor?.middleName, doctor?.lastName].filter(Boolean).join(" ") ||
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    "Doctor"

  if (loading) {
    return (
      <section className="flex flex-col gap-6">
        <PageHeader title="Doctor Application" />
        <StatePanel title="Loading doctor details…" />
      </section>
    )
  }

  if (!doctor) {
    return (
      <section className="flex flex-col gap-6">
        <PageHeader title="Doctor Application" />
        {loadError ? (
          <StatePanel title={loadError} description="Check your connection and try again." onRetry={load} />
        ) : (
          <StatePanel
            title={`${fullName} hasn't completed a doctor profile yet.`}
            description="There's nothing to review until they submit their doctor registration."
          />
        )}
      </section>
    )
  }

  return (
    <section className="flex flex-col gap-6">
      <PageHeader title="Doctor Application" />

      <ProfileSummary
        name={fullName}
        status={doctor.status}
        imageUrl={doctor.profilePicture}
        subtitle={`${humanize(doctor.medicalSpecialty) ?? "Specialty not provided"}${
          doctor.yearsOfPractice ? ` · ${doctor.yearsOfPractice} yrs experience` : ""
        }`}
      >
        {user?.email && (
          <a href={`mailto:${user.email}`} className="inline-flex items-center gap-1.5 hover:text-[#1D4ED8]">
            <Mail className="h-4 w-4" />
            {user.email}
          </a>
        )}
        {user?.phone && (
          <a href={`tel:${user.phone}`} className="inline-flex items-center gap-1.5 hover:text-[#1D4ED8]">
            <Phone className="h-4 w-4" />
            {user.phone}
          </a>
        )}
      </ProfileSummary>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-6">
          <Card title="Personal Information">
            <FieldGrid
              fields={[
                { label: "First name", value: doctor.firstName },
                { label: "Middle name", value: doctor.middleName },
                { label: "Last name", value: doctor.lastName },
                { label: "Gender", value: humanize(doctor.gender) },
                { label: "Date of birth", value: formatDate(doctor.dateOfBirth) },
                { label: "Email", value: user?.email },
                { label: "Phone", value: user?.phone },
                { label: "State of residence", value: doctor.currentStateOfResidence },
                { label: "LGA", value: doctor.lga },
                { label: "Preferred language", value: doctor.preferredLanguage },
                { label: "Communication preference", value: humanize(doctor.communicationPreference) },
              ]}
            />
          </Card>

          <Card title="Professional Information">
            <FieldGrid
              fields={[
                { label: "Medical specialty", value: humanize(doctor.medicalSpecialty) },
                { label: "General consultation", value: yesNo(doctor.generalConsultation) },
                { label: "Years of practice", value: doctor.yearsOfPractice },
                { label: "Degree / qualification", value: doctor.degree },
                { label: "University / medical school", value: doctor.university },
                { label: "Medical license number", value: doctor.medicalLicenseNumber },
                { label: "Licensing body", value: doctor.licensingBody },
                {
                  label: "Affiliate hospital",
                  value: doctor.affiliateHospital ? hospitalName ?? doctor.affiliateHospital : undefined,
                },
                { label: "Consultation availability", value: doctor.consultationAvailability },
              ]}
            />
            <div className="mt-6 border-t border-[#F0F1F8] pt-5">
              <h3 className="mb-2 text-xs text-[#7A819F]">Biography / professional summary</h3>
              <p className="whitespace-pre-line text-sm leading-relaxed text-[#1E1E1E]">
                {doctor.biography || <span className="text-[#B4B8CC]">Not provided</span>}
              </p>
            </div>
          </Card>

          <Card title="Documents">
            <DocumentGrid
              documents={[
                { label: "Medical license", src: doctor.medicalLicenseImage },
                { label: "Proof of identification", src: doctor.proofOfIdentificationImage },
                { label: "Proof of qualification", src: doctor.proofOfQualificationImage },
              ]}
            />
          </Card>

          <Card title="Bank Details">
            <FieldGrid
              fields={[
                { label: "Bank name", value: doctor.bankName },
                { label: "Account name", value: doctor.recipientName },
                { label: "Account number", value: doctor.accountNumber },
              ]}
            />
          </Card>
        </div>

        <ReviewPanel
          subjectName={fullName}
          noun="application"
          status={doctor.status}
          facts={[
            { label: "Agreed to terms", value: yesNo(doctor.agreeToTerms) },
            { label: "Consent to Liferail", value: yesNo(doctor.consentToLiferail) },
            { label: "Can practice", value: yesNo(doctor.canPractice) },
            { label: "Submitted", value: formatDate(doctor.createdAt) },
          ]}
          missingRequirements={doctor.missingRequirements}
          reviewedAt={doctor.reviewedAt}
          rejectionReason={doctor.rejectionReason}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      </div>
    </section>
  )
}
