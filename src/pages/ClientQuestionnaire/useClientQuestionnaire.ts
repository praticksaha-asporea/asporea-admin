import { useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";

import asporeaLogo from "../../assets/asporeaLogo.png";
import {
  getQuestionnaireTemplatesApi,
  createQuestionnaireTemplateApi,
  toggleQuestionnaireTemplateStatusApi,
  getQuestionnaireResponsesApi,
  markQuestionnaireResponseReviewedApi,
  updateQuestionnaireTemplateApi,
} from "../../service/apis/questionnaire.api";
import type {
  QuestionnaireTemplateItem,
  ClientQuestionnaireResponseItem,
} from "../../types/responses/questionnaire/questionnaire.responses";
import type {
  QuestionItemPayload,
  QuestionInputType,
} from "../../types/payloads/questionnaire/questionnaire.payloads";

const PUBLIC_PORTAL_URL = (
  import.meta.env.VITE_PUBLIC_CLIENT_PORTAL
).replace(/\/$/, "");

export const PRESET_BANNER_COUNTRIES = [
  "Malta",
  "Germany",
  "Slovakia",
  "Serbia",
  "Poland",
  "Singapore",
  "Israel",
  "Qatar",
  "UAE",
  "Russia",
  "Japan",
];

export function useClientQuestionnaire() {
  const [activeTab, setActiveTab] = useState<"formats" | "responses">("formats");

  // Templates State
  const [templates, setTemplates] = useState<QuestionnaireTemplateItem[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);

  // Responses State
  const [responses, setResponses] = useState<ClientQuestionnaireResponseItem[]>(
    []
  );
  const [loadingResponses, setLoadingResponses] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [countryFilter, setCountryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalResponses, setTotalResponses] = useState(0);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(
    null
  );

  // Mode B: Personalized Client Link Modal State
  const [personalizedModalTpl, setPersonalizedModalTpl] =
    useState<QuestionnaireTemplateItem | null>(null);
  const [personalizedForm, setPersonalizedForm] = useState({
    companyName: "",
    contactPerson: "",
    whatsappNumber: "",
    email: "",
    jobCategory: "",
  });

  // Create / Edit Country Format Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [creatingTemplate, setCreatingTemplate] = useState(false);
  const [newFormatTitle, setNewFormatTitle] = useState("");
  const [newFormatCountry, setNewFormatCountry] = useState("");
  const [newFormatDesc, setNewFormatDesc] = useState("");
  const [newFormatBanner, setNewFormatBanner] = useState("");
  const [newQuestions, setNewQuestions] = useState<QuestionItemPayload[]>([
    {
      code: "a",
      questionText: "",
      inputType: "yes_no",
      required: true,
    },
  ]);

  const openCreateModal = () => {
    setEditingTemplateId(null);
    setNewFormatTitle("");
    setNewFormatCountry("");
    setNewFormatDesc("");
    setNewFormatBanner("");
    setNewQuestions([
      { code: "a", questionText: "", inputType: "yes_no", required: true },
    ]);
    setCreateModalOpen(true);
  };

  const openEditModal = (tpl: QuestionnaireTemplateItem) => {
    setEditingTemplateId(tpl._id);
    setNewFormatTitle(tpl.title);
    setNewFormatCountry(tpl.country);
    setNewFormatDesc(tpl.description || "");
    setNewFormatBanner((tpl as any).bannerImage || "");
    setNewQuestions(
      tpl.questions.map((q) => ({
        ...q,
      }))
    );
    setCreateModalOpen(true);
  };

  // View Full Response Modal (CEO / Management Sheet)
  const [selectedResponse, setSelectedResponse] =
    useState<ClientQuestionnaireResponseItem | null>(null);

  const fetchTemplates = useCallback(async () => {
    setLoadingTemplates(true);
    try {
      const res = await getQuestionnaireTemplatesApi();
      if (res?.success && Array.isArray(res.data)) {
        setTemplates(res.data);
      }
    } finally {
      setLoadingTemplates(false);
    }
  }, []);

  const fetchResponses = useCallback(async () => {
    setLoadingResponses(true);
    try {
      const res = await getQuestionnaireResponsesApi({
        keyword,
        country: countryFilter,
        status: statusFilter,
        page,
        limit: 10,
      });
      if (res?.success && res.data) {
        setResponses(res.data.data || []);
        setTotalPages(res.data.pagination?.totalPages || 1);
        setTotalResponses(res.data.pagination?.total || 0);
      }
    } finally {
      setLoadingResponses(false);
    }
  }, [keyword, countryFilter, statusFilter, page]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  useEffect(() => {
    fetchResponses();
  }, [fetchResponses]);

  // Build Universal or Personalized Link
  const buildShareLink = (
    slug: string,
    custom?: {
      companyName?: string;
      contactPerson?: string;
      whatsappNumber?: string;
      email?: string;
      jobCategory?: string;
    }
  ) => {
    const url = new URL(`${PUBLIC_PORTAL_URL}/employer/questionnaire/${slug}`);
    if (custom) {
      url.searchParams.set("mode", "personalized");
      if (custom.companyName?.trim())
        url.searchParams.set("company", custom.companyName.trim());
      if (custom.contactPerson?.trim())
        url.searchParams.set("name", custom.contactPerson.trim());
      if (custom.whatsappNumber?.trim())
        url.searchParams.set("wa", custom.whatsappNumber.trim());
      if (custom.email?.trim())
        url.searchParams.set("email", custom.email.trim());
      if (custom.jobCategory?.trim())
        url.searchParams.set("role", custom.jobCategory.trim());
    }
    return url.toString();
  };

  const handleCopyLink = (slug: string, custom?: typeof personalizedForm) => {
    const link = buildShareLink(slug, custom);
    navigator.clipboard.writeText(link);
    toast.success("Questionnaire link copied! Ready to send.");
  };

  const handleShareOnWhatsApp = (
    tpl: QuestionnaireTemplateItem,
    custom?: typeof personalizedForm
  ) => {
    const link = buildShareLink(tpl.slug, custom);
    const greetingTarget = custom?.contactPerson?.trim()
      ? ` ${custom.contactPerson.trim()}`
      : "";

    const message = `Hello! Greetings from *Asporea Human Resource Consultants*.\n\nTo ensure accurate and transparent information regarding the *${tpl.country} recruitment opportunity*, we request you to review and confirm the initial employment and cost-related details.\n\n*Submit Your Details:*\n\n${link}\n\nKindly provide clear and accurate information for each point to ensure transparency throughout the recruitment process.\n\n*Employer Company Registration*\n\nIf you wish to register your company details with us, please use the link below:\n\nhttps://talentmobility.world/employer/kyc/\n\nThank you for your cooperation.\n\n*Team Asporea Human Resource Consultants*`;

    const cleanPhone = (custom?.whatsappNumber || "").replace(/\D/g, "");
    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`
      : `https://wa.me/?text=${encodeURIComponent(message)}`;

    window.open(waUrl, "_blank");
  };

  const handleToggleStatus = async (templateId: string) => {
    const res = await toggleQuestionnaireTemplateStatusApi(templateId);
    if (res?.success) {
      toast.success(res.message || "Status updated");
      fetchTemplates();
    }
  };

  // Dynamic Question Builder Helpers
  const addQuestionRow = () => {
    const nextChar = String.fromCharCode(97 + newQuestions.length); // a, b, c...
    setNewQuestions((prev) => [
      ...prev,
      {
        code: nextChar,
        questionText: "",
        inputType: "yes_no",
        required: true,
      },
    ]);
  };

  const removeQuestionRow = (idx: number) => {
    if (newQuestions.length <= 1) return;
    setNewQuestions((prev) =>
      prev
        .filter((_, i) => i !== idx)
        .map((item, i) => ({ ...item, code: String.fromCharCode(97 + i) }))
    );
  };

  const updateQuestionRow = (
    idx: number,
    field: keyof QuestionItemPayload,
    value: any
  ) => {
    setNewQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== idx) return q;
        const updated: QuestionItemPayload = { ...q, [field]: value };
        if (field === "inputType") {
          const t = value as QuestionInputType;
          if (t === "number_with_unit") updated.units = ["Days", "Weeks"];
          if (t === "radio_options" && !updated.options?.length) {
            updated.options = ["Option 1", "Option 2", "No"];
          }
        }
        return updated;
      })
    );
  };

  const handleCreateFormat = async (values: {
    title: string;
    country: string;
    description: string;
    bannerImage?: string;
    questions: QuestionItemPayload[];
  }) => {
    setCreatingTemplate(true);
    try {
      const payload = {
        title: values.title.trim(),
        country: values.country.trim(),
        description: values.description.trim(),
        bannerImage: (values.bannerImage || "").trim(),
        questions: values.questions.map((q, idx) => ({
          ...q,
          code: String.fromCharCode(97 + idx),
          questionText: q.questionText.trim(),
        })),
      };

      const res = editingTemplateId
        ? await updateQuestionnaireTemplateApi(editingTemplateId, payload)
        : await createQuestionnaireTemplateApi(payload);

      if (res?.success) {
        toast.success(
          editingTemplateId
            ? "Questionnaire format updated!"
            : "New country questionnaire format created!"
        );
        setCreateModalOpen(false);
        setEditingTemplateId(null);
        setNewFormatTitle("");
        setNewFormatCountry("");
        setNewFormatDesc("");
        setNewFormatBanner("");
        setNewQuestions([
          { code: "a", questionText: "", inputType: "yes_no", required: true },
        ]);
        fetchTemplates();
      }
    } finally {
      setCreatingTemplate(false);
    }
  };

  const handleOpenResponse = async (item: ClientQuestionnaireResponseItem) => {
    setSelectedResponse(item);
    if (item.status === "new") {
      const res = await markQuestionnaireResponseReviewedApi(item._id);
      if (res?.success) {
        setResponses((prev) =>
          prev.map((r) => (r._id === item._id ? { ...r, status: "reviewed" } : r))
        );
      }
    }
  };

  const formatSummaryForCopy = (item: ClientQuestionnaireResponseItem) => {
    const lines = [
      `*ASPOREA — INITIAL CLIENT TERMS (${item.country.toUpperCase()})*`,
      `Ref No: ${item.referenceNo}`,
      `Company: ${item.clientDetails.companyName}`,
      `Contact: ${item.clientDetails.contactPerson} (${item.clientDetails.whatsappNumber})`,
      `Position / Trade: ${item.clientDetails.jobCategory}`,
      item.clientDetails.email ? `Email: ${item.clientDetails.email}` : "",
      `------------------------------------------`,
      ...item.answers.map(
        (a) =>
          `(${a.code}) ${a.questionText}: *${a.answer}*${a.extraDetail ? ` (${a.extraDetail})` : ""
          }`
      ),
    ];
    return lines.filter(Boolean).join("\n");
  };

  const handleDownloadOfficialPdf = (item: ClientQuestionnaireResponseItem) => {
    const submittedDate = new Date(item.submittedAt).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    const fileName = `${item.country} - ${item.referenceNo}`
      .replace(/[\\/:*?"<>|]/g, "-")
      .trim();

    const escapeHtml = (str: string) =>
      String(str || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");

    const rowsHtml = item.answers
      .map((ans) => {
        const badgeBg =
          ans.answer === "Yes"
            ? "#dcfce7; color:#166534; border:1px solid #86efac"
            : ans.answer === "No"
              ? "#fee2e2; color:#991b1b; border:1px solid #fca5a5"
              : "#f1f5f9; color:#334155; border:1px solid #cbd5e1";

        return `
          <tr>
            <td style="width:42px; text-align:center; font-weight:700; color:#0D80F2;">(${escapeHtml(ans.code)})</td>
            <td style="color:#1e293b; font-weight:500;">${escapeHtml(ans.questionText)}</td>
            <td style="width:190px; text-align:right;">
              <span style="display:inline-block; padding:3px 10px; border-radius:6px; font-size:11px; font-weight:700; background:${badgeBg};">
                ${escapeHtml(ans.answer)}
              </span>
              ${ans.extraDetail
            ? `<div style="margin-top:4px; font-size:11px; font-weight:600; color:#92400e; background:#fffbeb; border:1px solid #fde68a; padding:2px 8px; border-radius:5px; display:inline-block;">${escapeHtml(ans.extraDetail)}</div>`
            : ""
          }
            </td>
          </tr>
        `;
      })
      .join("");
    // console.log(`${escapeHtml(item.country)} - ${escapeHtml(item.referenceNo)}`);
    const printHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${escapeHtml(fileName)}</title>
          <style>
            @page {
              size: A4;
              margin: 12mm;
            }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            body {
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
              margin: 0;
              padding: 0;
              color: #0f172a;
              background: #ffffff;
              font-size: 12px;
            }
            .header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              border-bottom: 2px solid #0D80F2;
              padding-bottom: 12px;
              margin-bottom: 14px;
            }
            .logo-box img {
              height: 44px;
              width: auto;
              object-fit: contain;
            }
            .doc-meta {
              text-align: right;
            }
            .ref-badge {
              display: inline-block;
              background: #eff6ff;
              color: #0D80F2;
              border: 1px solid #bfdbfe;
              font-family: monospace;
              font-weight: 700;
              font-size: 12px;
              padding: 3px 10px;
              border-radius: 6px;
              margin-bottom: 4px;
            }
            .title-bar {
              background: #0D80F2;
              color: #ffffff;
              padding: 8px 14px;
              border-radius: 8px;
              font-size: 14px;
              font-weight: 700;
              letter-spacing: 0.3px;
              margin-bottom: 12px;
              display: flex;
              justify-content: space-between;
            }
            .client-grid {
              display: grid;
              grid-template-columns: repeat(2, 1fr);
              gap: 8px 16px;
              background: #f8fafc;
              border: 1px solid #e2e8f0;
              border-radius: 8px;
              padding: 10px 14px;
              margin-bottom: 14px;
            }
            .client-item span {
              display: block;
              font-size: 10px;
              text-transform: uppercase;
              color: #64748b;
              font-weight: 600;
            }
            .client-item strong {
              font-size: 12px;
              color: #0f172a;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 16px;
            }
            th {
              background: #f1f5f9;
              color: #334155;
              font-size: 11px;
              text-transform: uppercase;
              padding: 8px 10px;
              border: 1px solid #cbd5e1;
              text-align: left;
            }
            td {
              padding: 7px 10px;
              border: 1px solid #e2e8f0;
              vertical-align: middle;
              font-size: 11.5px;
              line-height: 1.35;
            }
            tr:nth-child(even) td {
              background: #fafbfc;
            }
            .footer {
              margin-top: 18px;
              padding-top: 10px;
              border-top: 1px dashed #cbd5e1;
              display: flex;
              justify-content: space-between;
              font-size: 10.5px;
              color: #64748b;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="logo-box">
              <img id="brandLogo" src="${asporeaLogo}" alt="Asporea Logo" />
            </div>
            <div class="doc-meta">
              <div class="ref-badge">${escapeHtml(item.referenceNo)}</div>
              <div style="font-size:11px; color:#475569;">Submitted: ${escapeHtml(submittedDate)}</div>
              <div style="font-size:10px; color:#64748b;">Source: ${escapeHtml(item.linkMode.toUpperCase())} LINK</div>
            </div>
          </div>

          <div class="title-bar">
            <span>${escapeHtml(item.templateTitle)}</span>
            <span>COUNTRY: ${escapeHtml(item.country.toUpperCase())}</span>
          </div>

          <div class="client-grid">
            <div class="client-item">
              <span>Employer / Company Name</span>
              <strong>${escapeHtml(item.clientDetails.companyName)}</strong>
            </div>
            <div class="client-item">
              <span>Contact Person</span>
              <strong>${escapeHtml(item.clientDetails.contactPerson)}</strong>
            </div>
            <div class="client-item">
              <span>WhatsApp Number</span>
              <strong>${escapeHtml(item.clientDetails.whatsappNumber)}</strong>
            </div>
            <div class="client-item">
              <span>Required Position / Trade</span>
              <strong>${escapeHtml(item.clientDetails.jobCategory)}</strong>
            </div>
            ${item.clientDetails.email
        ? `<div class="client-item" style="grid-column: span 2;">
                    <span>Official Email</span>
                    <strong>${escapeHtml(item.clientDetails.email)}</strong>
                  </div>`
        : ""
      }
          </div>

          <table>
            <thead>
              <tr>
                <th style="text-align:center;">Pt.</th>
                <th>Recruitment & Facility Terms</th>
                <th style="text-align:right;">Client Confirmation</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>

          <div class="footer">
            <div>Generated by Asporea Onboarding Portal</div>
            <div>Authorized Management Review Copy</div>
          </div>
        </body>
      </html>
    `;

    const oldFrame = document.getElementById("asporea-pdf-print-frame");
    if (oldFrame) oldFrame.remove();

    const iframe = document.createElement("iframe");
    iframe.id = "asporea-pdf-print-frame";
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    doc.open();
    doc.write(printHtml);
    doc.close();

    const triggerPrint = () => {
      const originalTitle = document.title;
      let restored = false;

      const restore = () => {
        if (restored) return;
        restored = true;
        document.title = originalTitle;
        window.removeEventListener("afterprint", restore);
        iframe.contentWindow?.removeEventListener("afterprint", restore);
      };

      document.title = fileName; // the print dialog uses this as the default filename
      window.addEventListener("afterprint", restore);
      iframe.contentWindow?.addEventListener("afterprint", restore);
      setTimeout(restore, 60_000); // safety net if afterprint never fires

      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    };

    const img = doc.getElementById("brandLogo") as HTMLImageElement | null;
    if (img && !img.complete) {
      img.onload = () => setTimeout(triggerPrint, 150);
      img.onerror = () => setTimeout(triggerPrint, 150);
    } else {
      setTimeout(triggerPrint, 200);
    }
  };

  const isPresetCountrySelected = PRESET_BANNER_COUNTRIES.some(
    (c) => c.toLowerCase() === newFormatCountry.trim().toLowerCase()
  );

  return {
    activeTab,
    setActiveTab,
    templates,
    loadingTemplates,
    responses,
    loadingResponses,
    keyword,
    setKeyword,
    countryFilter,
    setCountryFilter,
    statusFilter,
    setStatusFilter,
    page,
    setPage,
    totalPages,
    totalResponses,
    personalizedModalTpl,
    setPersonalizedModalTpl,
    personalizedForm,
    setPersonalizedForm,
    createModalOpen,
    setCreateModalOpen,
    creatingTemplate,
    newFormatTitle,
    setNewFormatTitle,
    newFormatCountry,
    setNewFormatCountry,
    newFormatDesc,
    setNewFormatDesc,
    newFormatBanner,
    setNewFormatBanner,
    isPresetCountrySelected,
    newQuestions,
    addQuestionRow,
    removeQuestionRow,
    updateQuestionRow,
    handleCreateFormat,
    handleCopyLink,
    handleShareOnWhatsApp,
    handleToggleStatus,
    selectedResponse,
    setSelectedResponse,
    handleOpenResponse,
    formatSummaryForCopy,
    handleDownloadOfficialPdf,
    editingTemplateId,
    openCreateModal,
    openEditModal,
  };
}