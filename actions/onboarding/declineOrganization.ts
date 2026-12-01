import type { AxiosError } from "axios";

import axiosInstance from "@shared/lib/axiosInstance";
import type { Organization } from "@/actions/onboarding/getOrganizations";

export type DeclineOrganizationResponse = {
  success: boolean;
  message: string;
  data: Organization;
  timestamp: string;
};

export async function declineOrganization(organizationId: string, payload: { reason: string }) {
  if (!organizationId.trim()) {
    throw new Error("Organization ID is required.");
  }

  if (!payload.reason.trim()) {
    throw new Error("A reason is required to decline an organization.");
  }

  try {
    const { data } = await axiosInstance.post<DeclineOrganizationResponse>(
      `/onboarding/organizations/${organizationId}/decline`,
      { reason: payload.reason.trim() },
    );

    return data;
  } catch (error) {
    const axiosError = error as AxiosError<{ message?: string }>;
    const message =
      axiosError.response?.data?.message ??
      axiosError.response?.statusText ??
      axiosError.message ??
      "Unable to decline organization. Please try again.";

    throw new Error(message);
  }
}
