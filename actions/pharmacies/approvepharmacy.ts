import type { AxiosError } from "axios";

import { pharmacyAxiosInstance } from "@shared/lib/axiosInstance";
import type { GetPharmacyByIdResponse } from "./getpharmacybyid";

export type ApprovePharmacyResponse = GetPharmacyByIdResponse;

export async function approvePharmacy(pharmacyId: string) {
  if (!pharmacyId.trim()) {
    throw new Error("Pharmacy ID is required.");
  }

  try {
    const { data } = await pharmacyAxiosInstance.post<ApprovePharmacyResponse>(
      `/pharmacies/admin/${pharmacyId}/approve`,
    );

    return data;
  } catch (error) {
    const axiosError = error as AxiosError<{ message?: string }>;
    const message =
      axiosError.response?.data?.message ??
      axiosError.response?.statusText ??
      axiosError.message ??
      "Unable to approve pharmacy. Please try again.";

    throw new Error(message);
  }
}
