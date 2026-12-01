import type { AxiosError } from "axios";

import { hospitalAxiosInstance } from "@shared/lib/axiosInstance";
import type { GetHospitalByIdResponse } from "./gethospitalbyid";

export type RejectHospitalPayload = {
  reason: string;
};

export type RejectHospitalResponse = GetHospitalByIdResponse;

export async function rejectHospital(hospitalId: string, payload: RejectHospitalPayload) {
  if (!hospitalId.trim()) {
    throw new Error("Hospital ID is required.");
  }

  try {
    const { data } = await hospitalAxiosInstance.post<RejectHospitalResponse>(
      `/hospitals/admin/${hospitalId}/reject`,
      { reason: payload.reason.trim() },
    );

    return data;
  } catch (error) {
    const axiosError = error as AxiosError<{ message?: string }>;
    const message =
      axiosError.response?.data?.message ??
      axiosError.response?.statusText ??
      axiosError.message ??
      "Unable to reject hospital. Please try again.";

    throw new Error(message);
  }
}
