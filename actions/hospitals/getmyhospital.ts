import type { AxiosError } from "axios";

import { hospitalAxiosInstance } from "@shared/lib/axiosInstance";
import type { GetHospitalByIdResponse } from "./gethospitalbyid";

/** Hospital owned by the logged-in hospital admin. */
export async function fetchMyHospital() {
  try {
    const { data } = await hospitalAxiosInstance.get<GetHospitalByIdResponse>(
      "/hospitals/my-hospital",
    );

    return data;
  } catch (error) {
    const axiosError = error as AxiosError<{ message?: string }>;
    const message =
      axiosError.response?.data?.message ??
      axiosError.response?.statusText ??
      axiosError.message ??
      "Unable to fetch your hospital. Please try again.";

    throw new Error(message);
  }
}
