import type { AxiosError } from "axios";

import { laboratoryAxiosInstance } from "@shared/lib/axiosInstance";
import type { GetLabByIdResponse } from "./getlabsbyid";

export type ApproveLabResponse = GetLabByIdResponse;

export async function approveLab(laboratoryId: string) {
  if (!laboratoryId.trim()) {
    throw new Error("Laboratory ID is required.");
  }

  try {
    const { data } = await laboratoryAxiosInstance.post<ApproveLabResponse>(
      `/laboratories/admin/${laboratoryId}/approve`,
    );

    return data;
  } catch (error) {
    const axiosError = error as AxiosError<{ message?: string }>;
    const message =
      axiosError.response?.data?.message ??
      axiosError.response?.statusText ??
      axiosError.message ??
      "Unable to approve laboratory. Please try again.";

    throw new Error(message);
  }
}
