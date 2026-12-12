export interface KycUploadedDocItem {
  _id: string;
  path?: string;
  fileUrl?: string;
  url?: string;
  originalName?: string;
  fileName?: string;
  mimeType?: string;
}

export interface KycRequestItem {
  _id: string;
  id: string;  
  entityId: string; 
  company: string;
  regNo: string;
  type: "Employer" | "Agency" | "Outsourcing";
  ownership: string;
  country: "Malta" | "India" | "International";
  email: string;
  website: string;
  officialPhone: string;
  spoc: string;
  spocDesignation: string;
  spocPhone: string;
  spocEmail: string;
  readiness: string;
  status: "Pending" | "Approved" | "Rejected";
  rejectionReason: string | null;
  docReg: string;
  docLic: string;
  docTax: string;
  docs: {
    registrationCert: KycUploadedDocItem | null;
    commercialLicense: KycUploadedDocItem | null;
    taxCert: KycUploadedDocItem | null;
    ownerIdDoc: KycUploadedDocItem | null;
  };
  ownerNationality: string;
  ownerName: string;
  ownerDocType: string;
  ownerIdNum: string;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface KycRequestStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
}

export interface KycRequestsListData {
  records: KycRequestItem[];
  stats: KycRequestStats;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
