import type { AxiosError } from "axios";

import { laboratoryAxiosInstance } from "@shared/lib/axiosInstance";
import type { Lab, LabStatus } from "./getlabsbyid";

export type GetLabsResponse = {
  success: boolean;
  message: string;
  data: Lab[];
  timestamp: string;
};

const LAB_STATUSES: LabStatus[] = ["PENDING_APPROVAL", "ACTIVE", "SUSPENDED", "REJECTED"];

const toError = (error: unknown, fallback: string) => {
  const axiosError = error as AxiosError<{ message?: string }>;
  return new Error(
    axiosError.response?.data?.message ??
      axiosError.response?.statusText ??
      axiosError.message ??
      fallback,
  );
};

export async function fetchLabsByStatus(status: LabStatus) {
  try {
    const { data } = await laboratoryAxiosInstance.get<GetLabsResponse>(
      `/laboratories/status/${status}`,
    );

    return data;
  } catch (error) {
    throw toError(error, "Unable to fetch labs by status. Please try again.");
  }
}

/**
 * The laboratory service has no "list all" endpoint, so this combines
 * the per-status lists into one.
 */
export async function fetchLabs(): Promise<GetLabsResponse> {
  const results = await Promise.allSettled(LAB_STATUSES.map(fetchLabsByStatus));
  const succeeded = results.filter(
    (r): r is PromiseFulfilledResult<GetLabsResponse> => r.status === "fulfilled",
  );

  if (succeeded.length === 0) {
    const firstError = results.find((r): r is PromiseRejectedResult => r.status === "rejected");
    throw firstError?.reason instanceof Error
      ? firstError.reason
      : new Error("Unable to fetch labs. Please try again.");
  }

  const byId = new Map<string, Lab>();
  for (const { value } of succeeded) {
    for (const lab of value.data ?? []) byId.set(lab.id, lab);
  }

  return {
    success: true,
    message: succeeded[0].value.message,
    data: [...byId.values()],
    timestamp: succeeded[0].value.timestamp,
  };
}
