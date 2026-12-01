import type { AxiosError } from "axios";

import { pharmacyAxiosInstance } from "@shared/lib/axiosInstance";
import type { Pharmacy, PharmacyStatus } from "./getpharmacybyid";

export type GetPharmaciesResponse = {
  success: boolean;
  message: string;
  data: Pharmacy[];
  timestamp: string;
};

const PHARMACY_STATUSES: PharmacyStatus[] = ["PENDING_APPROVAL", "ACTIVE", "SUSPENDED", "REJECTED"];

const toError = (error: unknown, fallback: string) => {
  const axiosError = error as AxiosError<{ message?: string }>;
  return new Error(
    axiosError.response?.data?.message ??
      axiosError.response?.statusText ??
      axiosError.message ??
      fallback,
  );
};

export async function fetchPharmaciesByStatus(status: PharmacyStatus) {
  try {
    const { data } = await pharmacyAxiosInstance.get<GetPharmaciesResponse>(
      `/pharmacies/status/${status}`,
    );

    return data;
  } catch (error) {
    throw toError(error, "Unable to fetch pharmacies by status. Please try again.");
  }
}

/**
 * The pharmacy service has no "list all" endpoint, so this combines
 * the per-status lists into one.
 */
export async function fetchPharmacies(): Promise<GetPharmaciesResponse> {
  const results = await Promise.allSettled(PHARMACY_STATUSES.map(fetchPharmaciesByStatus));
  const succeeded = results.filter(
    (r): r is PromiseFulfilledResult<GetPharmaciesResponse> => r.status === "fulfilled",
  );

  if (succeeded.length === 0) {
    const firstError = results.find((r): r is PromiseRejectedResult => r.status === "rejected");
    throw firstError?.reason instanceof Error
      ? firstError.reason
      : new Error("Unable to fetch pharmacies. Please try again.");
  }

  const byId = new Map<string, Pharmacy>();
  for (const { value } of succeeded) {
    for (const pharmacy of value.data ?? []) byId.set(pharmacy.id, pharmacy);
  }

  return {
    success: true,
    message: succeeded[0].value.message,
    data: [...byId.values()],
    timestamp: succeeded[0].value.timestamp,
  };
}
