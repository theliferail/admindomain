import type { AxiosError } from "axios";

import { hospitalAxiosInstance } from "@shared/lib/axiosInstance";
import type { GetHospitalsResponse, HospitalStatus } from "./gethospitals";

export async function fetchHospitalsByStatus(status: HospitalStatus) {
  try {
    const { data } = await hospitalAxiosInstance.get<GetHospitalsResponse>(
      `/hospitals/status/${status}`,
    );

    return data;
  } catch (error) {
    const axiosError = error as AxiosError<{ message?: string }>;
    const message =
      axiosError.response?.data?.message ??
      axiosError.response?.statusText ??
      axiosError.message ??
      "Unable to fetch hospitals by status. Please try again.";

    throw new Error(message);
  }
}
