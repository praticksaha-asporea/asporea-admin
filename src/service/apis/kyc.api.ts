import httpsCall from "../httpCall";
import catchAsync from "../../utils/catchAsync";
import type { AxiosResponse } from "axios";
import type { ApiResponse } from "../../types/api/baseResponse";
import type {
  FilterKycRequestsQuery,
  ReviewKycRequestPayload,
} from "../../types/payloads/kyc/kyc.payloads";
import type {
  KycRequestItem,
  KycRequestsListData,
} from "../../types/responses/kyc/kyc.responses";

export const getKycRequestsApi: (
  params: FilterKycRequestsQuery,
) => Promise<ApiResponse<KycRequestsListData>> = catchAsync(
  async (
    params: FilterKycRequestsQuery,
  ): Promise<AxiosResponse<ApiResponse<KycRequestsListData>>> => {
    const query = new URLSearchParams();
    if (params.status) query.set("status", params.status);
    if (params.type) query.set("type", params.type);
    if (params.country) query.set("country", params.country);
    if (params.search?.trim()) query.set("search", params.search.trim());
    if (params.page) query.set("page", String(params.page));
    if (params.limit) query.set("limit", String(params.limit));

    const res = await httpsCall.get(`/bdm/kyc-requests?${query.toString()}`);
    return res;
  },
);

export const getKycRequestByIdApi: (
  id: string,
) => Promise<ApiResponse<KycRequestItem>> = catchAsync(
  async (id: string): Promise<AxiosResponse<ApiResponse<KycRequestItem>>> => {
    const res = await httpsCall.get(
      `/bdm/kyc-requests/${encodeURIComponent(id)}`,
    );
    return res;
  },
);

export const reviewKycRequestApi: (
  id: string,
  data: ReviewKycRequestPayload,
) => Promise<ApiResponse<KycRequestItem>> = catchAsync(
  async (
    id: string,
    data: ReviewKycRequestPayload,
  ): Promise<AxiosResponse<ApiResponse<KycRequestItem>>> => {
    const res = await httpsCall.patch(
      `/bdm/kyc-requests/${encodeURIComponent(id)}`,
      data,
    );
    return res;
  },
);