import httpsCall from "../httpCall";
import catchAsync from "../../utils/catchAsync";
import type { AxiosResponse } from "axios";
import type { ApiResponse } from "../../types/api/baseResponse";
import type { PaginatedData } from "../../types/responses/pagingData/common.responses";
import type {
  CreateQuestionnaireTemplatePayload,
  FilterQuestionnaireResponsesQuery,
} from "../../types/payloads/questionnaire/questionnaire.payloads";
import type {
  QuestionnaireTemplateItem,
  ClientQuestionnaireResponseItem,
} from "../../types/responses/questionnaire/questionnaire.responses";

export const getQuestionnaireTemplatesApi: () => Promise<
  ApiResponse<QuestionnaireTemplateItem[]>
> = catchAsync(
  async (): Promise<
    AxiosResponse<ApiResponse<QuestionnaireTemplateItem[]>>
  > => {
    const res = await httpsCall.get("/admin/questionnaire/templates");
    return res;
  },
);

export const createQuestionnaireTemplateApi: (
  data: CreateQuestionnaireTemplatePayload,
) => Promise<ApiResponse<QuestionnaireTemplateItem>> = catchAsync(
  async (
    data: CreateQuestionnaireTemplatePayload,
  ): Promise<AxiosResponse<ApiResponse<QuestionnaireTemplateItem>>> => {
    const res = await httpsCall.post("/admin/questionnaire/templates", data);
    return res;
  },
);

export const toggleQuestionnaireTemplateStatusApi: (
  templateId: string,
) => Promise<ApiResponse<QuestionnaireTemplateItem>> = catchAsync(
  async (
    templateId: string,
  ): Promise<AxiosResponse<ApiResponse<QuestionnaireTemplateItem>>> => {
    const res = await httpsCall.patch("/admin/questionnaire/toggle-status", {
      templateId,
    });
    return res;
  },
);

export const getQuestionnaireResponsesApi: (
  params: FilterQuestionnaireResponsesQuery,
) => Promise<ApiResponse<PaginatedData<ClientQuestionnaireResponseItem>>> =
  catchAsync(
    async (
      params: FilterQuestionnaireResponsesQuery,
    ): Promise<
      AxiosResponse<ApiResponse<PaginatedData<ClientQuestionnaireResponseItem>>>
    > => {
      const query = new URLSearchParams();
      if (params.keyword) query.set("keyword", params.keyword);
      if (params.country) query.set("country", params.country);
      if (params.status) query.set("status", params.status);
      if (params.page) query.set("page", String(params.page));
      if (params.limit) query.set("limit", String(params.limit));

      const res = await httpsCall.get(
        `/admin/questionnaire/responses?${query.toString()}`,
      );
      return res;
    },
  );

export const markQuestionnaireResponseReviewedApi: (
  responseId: string,
) => Promise<ApiResponse<ClientQuestionnaireResponseItem>> = catchAsync(
  async (
    responseId: string,
  ): Promise<AxiosResponse<ApiResponse<ClientQuestionnaireResponseItem>>> => {
    const res = await httpsCall.patch("/admin/questionnaire/responses", {
      responseId,
    });
    return res;
  },
);

export const updateQuestionnaireTemplateApi: (
  templateId: string,
  data: CreateQuestionnaireTemplatePayload & { bannerImage?: string },
) => Promise<ApiResponse<QuestionnaireTemplateItem>> = catchAsync(
  async (
    templateId: string,
    data: CreateQuestionnaireTemplatePayload & { bannerImage?: string },
  ): Promise<AxiosResponse<ApiResponse<QuestionnaireTemplateItem>>> => {
    const res = await httpsCall.put("/admin/questionnaire/templates", {
      templateId,
      ...data,
    });
    return res;
  },
);
