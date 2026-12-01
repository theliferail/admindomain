import type { AxiosError } from "axios";

import { hospitalAxiosInstance } from "@shared/lib/axiosInstance";
import type { GetHospitalByIdResponse } from "./gethospitalbyid";

export type ApproveHospitalResponse = GetHospitalByIdResponse;

export async function approveHospital(hospitalId: string) {
  if (!hospitalId.trim()) {
    throw new Error("Hospital ID is required.");
  }

  try {
    const { data } = await hospitalAxiosInstance.post<ApproveHospitalResponse>(
      `/hospitals/admin/${hospitalId}/approve`,
    );

    return data;
  } catch (error) {
    const axiosError = error as AxiosError<{ message?: string }>;
    const message =
      axiosError.response?.data?.message ??
      axiosError.response?.statusText ??
      axiosError.message ??
      "Unable to approve hospital. Please try again.";

    throw new Error(message);
  }
}
