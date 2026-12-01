import type { AxiosError } from "axios";

import axiosInstance from "@shared/lib/axiosInstance";

export type OrganizationType = "HOSPITAL" | "PHARMACY" | "LABORATORY";

export type OrganizationStatus =
  | "PENDING_ONBOARDING"
  | "PENDING_APPROVAL"
  | "ACTIVE"
  | "DECLINED"
  | "SUSPENDED"
  | "DELETED";

export type Organization = {
  id: string;
  name: string;
  email: string;
  phone: string;
  type: OrganizationType;
  status: OrganizationStatus;
  createdByUserId: string;
  adminUserId: string;
  /** Not returned by the API: filled in client-side by `linkOrganizations`. */
  hospitalId?: string;
  pharmacyId?: string;
  labId?: string;
  reviewedByUserId?: string;
  reviewedByName?: string;
  reviewedAt?: string;
  declineReason?: string;
  createdAt: string;
  updatedAt: string;
};

export type GetOrganizationsResponse = {
  success: boolean;
  message: string;
  data: Organization[];
  timestamp: string;
};

export async function fetchOnboardingOrganizations() {
  try {
    const { data } = await axiosInstance.get<GetOrganizationsResponse>(
      "/onboarding/organizations",
    );

    return data;
  } catch (error) {
    const axiosError = error as AxiosError<{ message?: string }>;
    const message =
      axiosError.response?.data?.message ??
      axiosError.response?.statusText ??
      axiosError.message ??
      "Unable to fetch onboarding organizations. Please try again.";

    throw new Error(message);
  }
}
