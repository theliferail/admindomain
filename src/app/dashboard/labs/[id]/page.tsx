"use client"

import { useParams } from "next/navigation"

import AdminLayout from "@modules/dashboard/layout/AdminLayout"
import BusinessApplication from "@modules/dashboard/components/pages/Account/BusinessApplication"

export default function LabDetailPage() {
  const params = useParams<{ id: string }>()

  return (
    <AdminLayout>
      <BusinessApplication kind="LAB" id={params.id ?? ""} />
    </AdminLayout>
  )
}
