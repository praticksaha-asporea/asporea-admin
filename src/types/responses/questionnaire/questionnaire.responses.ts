import type { QuestionItemPayload } from "../../payloads/questionnaire/questionnaire.payloads";

export interface QuestionnaireTemplateItem {
  _id: string;
  title: string;
  slug: string;
  country: string;
  bannerImage?: string;
  description: string;
  questions: QuestionItemPayload[];
  isActive: boolean;
  responsesCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface SubmittedAnswerItem {
  code: string;
  questionText: string;
  answer: string;
  extraDetail?: string;
}

export interface ClientQuestionnaireResponseItem {
  _id: string;
  referenceNo: string;
  templateId: string;
  templateTitle: string;
  templateSlug: string;
  country: string;
  linkMode: "universal" | "personalized";
  clientDetails: {
    companyName: string;
    contactPerson: string;
    whatsappNumber: string;
    email?: string;
    jobCategory: string;
  };
  answers: SubmittedAnswerItem[];
  status: "new" | "reviewed";
  submittedAt: string;
}
