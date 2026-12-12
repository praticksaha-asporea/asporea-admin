export type KycStatusFilter = "all" | "Pending" | "Approved" | "Rejected";
export type KycTypeFilter = "all" | "Employer" | "Agency" | "Outsourcing";
export type KycCountryFilter = "all" | "Malta" | "India" | "International";

export interface FilterKycRequestsQuery {
  status?: KycStatusFilter;
  type?: KycTypeFilter;
  country?: KycCountryFilter | string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface ReviewKycRequestPayload {
  action: "APPROVE" | "REJECT";
  rejectionReason?: string;
}
