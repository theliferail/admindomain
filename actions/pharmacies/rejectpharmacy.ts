import type { AxiosError } from "axios";

import { pharmacyAxiosInstance } from "@shared/lib/axiosInstance";
import type { GetPharmacyByIdResponse } from "./getpharmacybyid";

export type RejectPharmacyPayload = {
  reason: string;
};

export type RejectPharmacyResponse = GetPharmacyByIdResponse;

export async function rejectPharmacy(pharmacyId: string, payload: RejectPharmacyPayload) {
  if (!pharmacyId.trim()) {
    throw new Error("Pharmacy ID is required.");
  }

  try {
    const { data } = await pharmacyAxiosInstance.post<RejectPharmacyResponse>(
      `/pharmacies/admin/${pharmacyId}/reject`,
      { reason: payload.reason.trim() },
    );

    return data;
  } catch (error) {
    const axiosError = error as AxiosError<{ message?: string }>;
    const message =
      axiosError.response?.data?.message ??
      axiosError.response?.statusText ??
      axiosError.message ??
      "Unable to reject pharmacy. Please try again.";

    throw new Error(message);
  }
}
