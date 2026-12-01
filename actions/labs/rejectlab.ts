import type { AxiosError } from "axios";

import { laboratoryAxiosInstance } from "@shared/lib/axiosInstance";
import type { GetLabByIdResponse } from "./getlabsbyid";

export type RejectLabPayload = {
  reason: string;
};

export type RejectLabResponse = GetLabByIdResponse;

export async function rejectLab(laboratoryId: string, payload: RejectLabPayload) {
  if (!laboratoryId.trim()) {
    throw new Error("Laboratory ID is required.");
  }

  try {
    const { data } = await laboratoryAxiosInstance.post<RejectLabResponse>(
      `/laboratories/admin/${laboratoryId}/reject`,
      { reason: payload.reason.trim() },
    );

    return data;
  } catch (error) {
    const axiosError = error as AxiosError<{ message?: string }>;
    const message =
      axiosError.response?.data?.message ??
      axiosError.response?.statusText ??
      axiosError.message ??
      "Unable to reject laboratory. Please try again.";

    throw new Error(message);
  }
}
