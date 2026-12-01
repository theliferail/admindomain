"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"

import AdminLayout from "@/src/modules/dashboard/layout/AdminLayout"
import PendingTaskDetail from "@/src/modules/dashboard/components/pages/Home/PendingTaskDetail"
import type { TaskSection, TaskItem } from "@/src/modules/dashboard/components/pages/Home/PendingTaskDetail"
import type { Hospital } from "@/actions/hospitals/gethospitals"
import { fetchHospitalsByStatus } from "@/actions/hospitals/gethospitalsbystatus"

export default function HospitalPendingTasks() {
  const router = useRouter()
  const [hospitals, setHospitals] = useState<Hospital[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchHospitalsByStatus("PENDING_APPROVAL")
      .then((res) => setHospitals(res.data))
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }, [])

  const sections: TaskSection[] = useMemo(() => {
    if (hospitals.length === 0) return []

    return [
      {
        title: "Pending Approval",
        items: hospitals.map((h) => ({
          id: h.id,
          name: h.hospitalName,
          code: `#${h.id.slice(0, 6).toUpperCase()}`,
        })),
      },
    ]
  }, [hospitals])

  function handleView(item: TaskItem) {
    router.push(`/dashboard/hospital/${item.id}`)
  }

  return (
    <AdminLayout>
      <PendingTaskDetail
        heading="Hospital pending tasks"
        sections={sections}
        loading={loading}
        error={error}
        onView={handleView}
      />
    </AdminLayout>
  )
}
