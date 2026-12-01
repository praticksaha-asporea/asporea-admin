export type QuestionInputType =
  | "yes_no"
  | "yes_no_na"
  | "text"
  | "number_with_unit"
  | "radio_options";

export interface QuestionItemPayload {
  code: string;
  questionText: string;
  inputType: QuestionInputType;
  required: boolean;
  placeholder?: string;
  options?: string[];
  units?: string[];
  dependsOn?: {
    questionCode: string;
    expectedValue: string;
  };
  followUpTextWhenValue?: string;
  followUpPlaceholder?: string;
}

export interface CreateQuestionnaireTemplatePayload {
  title: string;
  country: string;
  description?: string;
  bannerImage?: string;
  questions: QuestionItemPayload[];
}

export interface FilterQuestionnaireResponsesQuery {
  keyword?: string;
  country?: string;
  status?: string;
  page?: number;
  limit?: number;
}
