import React, { useState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { createPortal } from "react-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import {
  FileSpreadsheet,
  Copy,
  UserPlus,
  Plus,
  Search,
  Eye,
  Printer,
  CheckCircle2,
  Trash2,
  X,
  Globe,
  ChevronDown,
  Check,
  Sparkles,
  Pencil,
} from "lucide-react";
import LoadingSpinner from "../../components/UI/loadingSpinner/LoadingSpinner";
import {
  useClientQuestionnaire,
  PRESET_BANNER_COUNTRIES,
} from "./useClientQuestionnaire";
import type {
  QuestionInputType,
  QuestionItemPayload,
} from "../../types/payloads/questionnaire/questionnaire.payloads";
import type { QuestionnaireTemplateItem } from "../../types/responses/questionnaire/questionnaire.responses";

const PUBLIC_PORTAL_URL = (
  import.meta.env.VITE_PUBLIC_PORTAL_URL ||
  "https://boarding.talentmobility.world"
).replace(/\/$/, "");

// ─── Authentic WhatsApp Vector Icon ───────────────────────────────────────────
const WhatsAppIcon: React.FC<{ className?: string }> = ({
  className = "w-4 h-4",
}) => (
  <svg
    viewBox="0 0 32 32"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M16.004 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.256.59 4.458 1.71 6.398L3.1 29.02l6.798-1.782a12.74 12.74 0 0 0 6.106 1.556h.006c7.058 0 12.798-5.74 12.798-12.8 0-3.42-1.332-6.636-3.75-9.054A12.716 12.716 0 0 0 16.004 3.2zm0 23.43h-.004a10.61 10.61 0 0 1-5.408-1.48l-.388-.23-4.034 1.058 1.076-3.932-.252-.402a10.586 10.586 0 0 1-1.624-5.644c0-5.864 4.77-10.634 10.638-10.634 2.84 0 5.51 1.106 7.518 3.116a10.566 10.566 0 0 1 3.112 7.522c0 5.864-4.772 10.626-10.634 10.626zm5.834-7.964c-.32-.16-1.892-.934-2.186-1.04-.292-.106-.506-.16-.72.16-.212.32-.824 1.04-1.01 1.252-.186.214-.372.24-.692.08-.32-.16-1.35-.498-2.572-1.588-.95-.848-1.592-1.894-1.778-2.214-.186-.32-.02-.492.14-.652.144-.144.32-.374.48-.56.16-.186.212-.32.32-.534.106-.212.052-.4-.026-.56-.08-.16-.72-1.734-.986-2.374-.26-.624-.524-.54-.72-.55l-.612-.01c-.214 0-.56.08-.852.4-.294.32-1.12 1.094-1.12 2.668s1.146 3.094 1.306 3.308c.16.212 2.256 3.444 5.466 4.83.764.33 1.36.526 1.824.674.766.244 1.464.21 2.016.128.614-.092 1.892-.774 2.158-1.52.266-.748.266-1.388.186-1.52-.08-.134-.292-.214-.612-.374z" />
  </svg>
);

// ─── Formik Validation Schema for Personalized Client Link Modal ──────────────
const personalizedLinkValidationSchema = Yup.object({
  companyName: Yup.string()
    .trim()
    .required("Company / Employer Name is required"),
  contactPerson: Yup.string()
    .trim()
    .required("Contact Person Name is required"),
  whatsappNumber: Yup.string()
    .trim()
    .matches(
      /^\+?[0-9\s-]{8,18}$/,
      "Enter a valid WhatsApp number with country code (e.g. +356 99123456)"
    )
    .required("WhatsApp Number is required"),
  jobCategory: Yup.string()
    .trim()
    .required("Required Position / Category is required"),
});

// ─── Personalized Client Link Modal (With Formik Validation) ─────────────────
interface PersonalizedLinkModalProps {
  template: QuestionnaireTemplateItem;
  onClose: () => void;
  onCopyLink: (
    slug: string,
    custom: {
      companyName: string;
      contactPerson: string;
      whatsappNumber: string;
      email: string;
      jobCategory: string;
    }
  ) => void;
  onShareWhatsApp: (
    tpl: QuestionnaireTemplateItem,
    custom: {
      companyName: string;
      contactPerson: string;
      whatsappNumber: string;
      email: string;
      jobCategory: string;
    }
  ) => void;
}

const PersonalizedLinkModal: React.FC<PersonalizedLinkModalProps> = ({
  template,
  onClose,
  onCopyLink,
  onShareWhatsApp,
}) => {
  const formik = useFormik({
    initialValues: {
      companyName: "",
      contactPerson: "",
      whatsappNumber: "",
      jobCategory: "",
    },
    validationSchema: personalizedLinkValidationSchema,
    validateOnMount: true,
    onSubmit: () => {},
  });

  const handleValidatedAction = async (action: "copy" | "whatsapp") => {
    const errors = await formik.validateForm();
    formik.setTouched({
      companyName: true,
      contactPerson: true,
      whatsappNumber: true,
      jobCategory: true,
    });

    if (Object.keys(errors).length > 0) {
      toast.error("Please fill all required client details first.");
      return;
    }

    const payload = {
      companyName: formik.values.companyName.trim(),
      contactPerson: formik.values.contactPerson.trim(),
      whatsappNumber: formik.values.whatsappNumber.trim(),
      email: "",
      jobCategory: formik.values.jobCategory.trim(),
    };

    if (action === "copy") {
      onCopyLink(template.slug, payload);
    } else {
      onShareWhatsApp(template, payload);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4 animate-modal-backdrop">
      <div className="bg-white/95 backdrop-blur-xl rounded-3xl max-w-md w-full shadow-[0_24px_60px_rgba(15,23,42,0.22)] overflow-hidden animate-modal-card">
        <div className="flex items-center justify-between px-6 py-4 bg-linear-to-r from-[#062a5e] via-[#0D80F2] to-blue-600 text-white">
          <div>
            <h3 className="text-base font-bold">Personalized Client Link</h3>
            <p className="text-[11px] text-blue-100">
              All fields are mandatory before generating link
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleValidatedAction("whatsapp");
          }}
          className="p-6 space-y-3.5"
        >
          {/* Field 1: Company Name */}
          <div>
            <input
              type="text"
              name="companyName"
              placeholder="Company / Employer Name *"
              value={formik.values.companyName}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className={`w-full px-4 py-2.5 text-sm bg-white border-0 rounded-xl shadow-[0_3px_14px_rgba(15,23,42,0.06)] focus:shadow-[0_6px_20px_rgba(13,128,242,0.15)] focus:ring-2 outline-none transition-all ${
                formik.touched.companyName && formik.errors.companyName
                  ? "ring-2 ring-rose-400/70"
                  : "focus:ring-[#0D80F2]/30"
              }`}
            />
            {formik.touched.companyName && formik.errors.companyName && (
              <p className="text-[11px] font-medium text-rose-600 mt-1 px-1">
                {formik.errors.companyName}
              </p>
            )}
          </div>

          {/* Field 2: Contact Person */}
          <div>
            <input
              type="text"
              name="contactPerson"
              placeholder="Client Contact Person Name *"
              value={formik.values.contactPerson}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className={`w-full px-4 py-2.5 text-sm bg-white border-0 rounded-xl shadow-[0_3px_14px_rgba(15,23,42,0.06)] focus:shadow-[0_6px_20px_rgba(13,128,242,0.15)] focus:ring-2 outline-none transition-all ${
                formik.touched.contactPerson && formik.errors.contactPerson
                  ? "ring-2 ring-rose-400/70"
                  : "focus:ring-[#0D80F2]/30"
              }`}
            />
            {formik.touched.contactPerson && formik.errors.contactPerson && (
              <p className="text-[11px] font-medium text-rose-600 mt-1 px-1">
                {formik.errors.contactPerson}
              </p>
            )}
          </div>

          {/* Field 3: WhatsApp Number */}
          <div>
            <input
              type="text"
              name="whatsappNumber"
              placeholder="WhatsApp Number with Country Code (e.g. +356 99123456) *"
              value={formik.values.whatsappNumber}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className={`w-full px-4 py-2.5 text-sm bg-white border-0 rounded-xl shadow-[0_3px_14px_rgba(15,23,42,0.06)] focus:shadow-[0_6px_20px_rgba(13,128,242,0.15)] focus:ring-2 outline-none transition-all ${
                formik.touched.whatsappNumber && formik.errors.whatsappNumber
                  ? "ring-2 ring-rose-400/70"
                  : "focus:ring-[#0D80F2]/30"
              }`}
            />
            {formik.touched.whatsappNumber && formik.errors.whatsappNumber && (
              <p className="text-[11px] font-medium text-rose-600 mt-1 px-1">
                {formik.errors.whatsappNumber}
              </p>
            )}
          </div>

          {/* Field 4: Required Position / Category */}
          <div>
            <input
              type="text"
              name="jobCategory"
              placeholder="Required Position / Category *"
              value={formik.values.jobCategory}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className={`w-full px-4 py-2.5 text-sm bg-white border-0 rounded-xl shadow-[0_3px_14px_rgba(15,23,42,0.06)] focus:shadow-[0_6px_20px_rgba(13,128,242,0.15)] focus:ring-2 outline-none transition-all ${
                formik.touched.jobCategory && formik.errors.jobCategory
                  ? "ring-2 ring-rose-400/70"
                  : "focus:ring-[#0D80F2]/30"
              }`}
            />
            {formik.touched.jobCategory && formik.errors.jobCategory && (
              <p className="text-[11px] font-medium text-rose-600 mt-1 px-1">
                {formik.errors.jobCategory}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-3">
            <button
              type="button"
              onClick={() => handleValidatedAction("copy")}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white shadow-[0_3px_12px_rgba(15,23,42,0.08)] text-xs font-semibold text-gray-700 transition-all cursor-pointer ${
                !formik.isValid
                  ? "opacity-55 hover:opacity-80"
                  : "hover:shadow"
              }`}
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Link
            </button>
            <button
              type="button"
              onClick={() => handleValidatedAction("whatsapp")}
              className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-linear-to-r from-[#25D366] to-[#128C7E] text-white text-xs font-semibold shadow-[0_6px_18px_rgba(37,211,102,0.3)] transition-all cursor-pointer ${
                !formik.isValid
                  ? "opacity-55 hover:opacity-80"
                  : "hover:brightness-105"
              }`}
            >
              <WhatsAppIcon className="w-3.5 h-3.5" />
              Send on WhatsApp
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ─── Borderless Shadowish Custom Animated Dropdown ────────────────────────────
interface DropdownOption {
  label: string;
  value: string;
}

interface ShadowDropdownProps {
  value: string;
  onChange: (val: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  className?: string;
  compact?: boolean;
}

const ShadowDropdown: React.FC<ShadowDropdownProps> = ({
  value,
  onChange,
  options,
  placeholder = "Select option",
  className = "",
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const selectedLabel =
    options.find((opt) => opt.value === value)?.label || placeholder;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 bg-white/85 backdrop-blur-md text-gray-700 font-medium border-0 transition-all duration-200 cursor-pointer ${
          compact
            ? "px-3 py-2 text-xs rounded-xl shadow-[0_3px_12px_rgba(15,23,42,0.06)] hover:shadow-[0_6px_18px_rgba(13,128,242,0.12)]"
            : "px-4 py-2.5 text-sm rounded-full shadow-[0_4px_20px_rgba(15,23,42,0.06)] hover:shadow-[0_8px_25px_rgba(13,128,242,0.12)]"
        } ${open ? "ring-2 ring-[#0D80F2]/30" : ""}`}
      >
        <span className="truncate">{selectedLabel}</span>
        <ChevronDown
          className={`w-4 h-4 text-gray-400 shrink-0 transition-transform duration-300 ${
            open ? "rotate-180 text-[#0D80F2]" : ""
          }`}
        />
      </button>

      <div
        className={`absolute right-0 left-0 mt-2 z-40 rounded-2xl bg-white/95 backdrop-blur-xl shadow-[0_14px_36px_rgba(15,23,42,0.14)] py-1.5 origin-top transition-all duration-200 ease-out ${
          open
            ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
            : "opacity-0 scale-95 -translate-y-1.5 pointer-events-none"
        }`}
      >
        <div className="max-h-56 overflow-y-auto px-1.5 space-y-0.5">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-blue-50 text-[#0D80F2] font-semibold"
                    : "text-gray-700 hover:bg-slate-50"
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && (
                  <Check className="w-3.5 h-3.5 text-[#0D80F2] shrink-0" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ─── Custom Animated Country Selector Dropdown (Modal) ────────────────────────
interface CountryDropdownProps {
  value: string;
  onChange: (val: string) => void;
  onBlur?: () => void;
  hasError?: boolean;
}

const CountryDropdown: React.FC<CountryDropdownProps> = ({
  value,
  onChange,
  onBlur,
  hasError = false,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const filteredCountries = PRESET_BANNER_COUNTRIES.filter((c) =>
    c.toLowerCase().includes(value.trim().toLowerCase())
  );

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <Globe className="w-4 h-4 text-[#0D80F2] absolute left-3.5 pointer-events-none" />
        <input
          type="text"
          placeholder="Select or type country (e.g., Germany, UAE)"
          value={value}
          onFocus={() => setOpen(true)}
          onBlur={onBlur}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          className={`w-full pl-10 pr-9 py-2.5 text-sm bg-white rounded-xl shadow-[0_3px_14px_rgba(15,23,42,0.06)] outline-none transition-all ${
            hasError
              ? "border border-rose-400 ring-2 ring-rose-400/40"
              : "border border-gray-200/80 focus:border-[#0D80F2] focus:ring-2 focus:ring-[#0D80F2]/20"
          }`}
        />
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="absolute right-2.5 p-1 text-gray-400 hover:text-[#0D80F2] cursor-pointer"
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-300 ${
              open ? "rotate-180 text-[#0D80F2]" : ""
            }`}
          />
        </button>
      </div>

      <div
        className={`absolute left-0 right-0 mt-2 z-50 rounded-2xl bg-white/95 backdrop-blur-xl shadow-[0_16px_40px_rgba(15,23,42,0.16)] py-2 origin-top transition-all duration-200 ease-out ${
          open
            ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
            : "opacity-0 scale-95 -translate-y-1.5 pointer-events-none"
        }`}
      >
        <div className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
          Preset Visual Countries
        </div>
        <div className="max-h-48 overflow-y-auto px-1.5 grid grid-cols-2 gap-1">
          {(filteredCountries.length > 0
            ? filteredCountries
            : PRESET_BANNER_COUNTRIES
          ).map((country) => {
            const isSelected =
              country.toLowerCase() === value.trim().toLowerCase();
            return (
              <button
                key={country}
                type="button"
                onClick={() => {
                  onChange(country);
                  setOpen(false);
                }}
                className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isSelected
                    ? "bg-[#0D80F2] text-white shadow-sm"
                    : "text-gray-700 hover:bg-blue-50/80 hover:text-[#0D80F2]"
                }`}
              >
                <span>{country}</span>
                {isSelected && <Check className="w-3.5 h-3.5" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ─── Formik Validation Schema for Create / Edit Country Format Modal ─────────
const createFormatValidationSchema = Yup.object({
  country: Yup.string()
    .trim()
    .min(2, "Country name must be at least 2 characters")
    .required("Country is required"),
  title: Yup.string()
    .trim()
    .min(3, "Format title must be at least 3 characters")
    .required("Format Title is required"),
  description: Yup.string().trim().max(350, "Max 350 characters allowed"),
  questions: Yup.array()
    .of(
      Yup.object({
        code: Yup.string().required(),
        questionText: Yup.string()
          .trim()
          .min(3, "Question must be at least 3 characters")
          .required("Question text is required"),
        inputType: Yup.string().required("Answer type is required"),
        required: Yup.boolean(),
      })
    )
    .min(1, "At least one question is required"),
});

interface CreateCountryFormatModalProps {
  isOpen: boolean;
  isEditing: boolean;
  isSaving: boolean;
  initialCountry: string;
  initialTitle: string;
  initialDescription: string;
  initialBanner: string;
  initialQuestions: QuestionItemPayload[];
  inputTypeOptions: DropdownOption[];
  onClose: () => void;
  onSubmitFormat: (values: {
    title: string;
    country: string;
    description: string;
    bannerImage?: string;
    questions: QuestionItemPayload[];
  }) => Promise<void>;
}

const CreateCountryFormatModal: React.FC<CreateCountryFormatModalProps> = ({
  isOpen,
  isEditing,
  isSaving,
  initialCountry,
  initialTitle,
  initialDescription,
  initialBanner,
  initialQuestions,
  inputTypeOptions,
  onClose,
  onSubmitFormat,
}) => {
  const formik = useFormik({
    enableReinitialize: true,
    initialValues: {
      country: initialCountry,
      title: initialTitle,
      description: initialDescription,
      bannerImage: initialBanner,
      questions: initialQuestions,
    },
    validationSchema: createFormatValidationSchema,
    onSubmit: async (values) => {
      await onSubmitFormat(values);
    },
  });

  if (!isOpen || typeof document === "undefined") return null;

  const isPresetCountry = PRESET_BANNER_COUNTRIES.some(
    (c) => c.toLowerCase() === formik.values.country.trim().toLowerCase()
  );

  const handleAddQuestion = () => {
    const nextChar = String.fromCharCode(97 + formik.values.questions.length);
    formik.setFieldValue("questions", [
      ...formik.values.questions,
      {
        code: nextChar,
        questionText: "",
        inputType: "yes_no",
        required: true,
      },
    ]);
  };

  const handleRemoveQuestion = (idx: number) => {
    if (formik.values.questions.length <= 1) return;
    const updated = formik.values.questions
      .filter((_, i) => i !== idx)
      .map((item, i) => ({ ...item, code: String.fromCharCode(97 + i) }));
    formik.setFieldValue("questions", updated);
  };

  const handleUpdateQuestion = (
    idx: number,
    field: keyof QuestionItemPayload,
    value: any
  ) => {
    const updated = formik.values.questions.map((q, i) => {
      if (i !== idx) return q;
      const nextItem: QuestionItemPayload = { ...q, [field]: value };
      if (field === "inputType") {
        const t = value as QuestionInputType;
        if (t === "number_with_unit") nextItem.units = ["Days", "Weeks"];
        if (t === "radio_options" && !nextItem.options?.length) {
          nextItem.options = ["Option 1", "Option 2", "No"];
        }
      }
      return nextItem;
    });
    formik.setFieldValue("questions", updated);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors = await formik.validateForm();

    formik.setTouched({
      country: true,
      title: true,
      description: true,
      questions: formik.values.questions.map(() => ({
        questionText: true,
        inputType: true,
      })) as any,
    });

    if (Object.keys(errors).length > 0) {
      toast.error("Please fill all required fields properly.");
      return;
    }

    await formik.submitForm();
  };

  return createPortal(
    // Backdrop has NO onClick handler -> clicking outside will NOT close the modal
    <div className="fixed inset-0 z-9999 bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-modal-backdrop">
      <form
        noValidate
        onSubmit={handleFormSubmit}
        className="relative my-auto bg-slate-50 rounded-3xl max-w-2xl w-full max-h-[88vh] flex flex-col shadow-[0_28px_75px_rgba(2,6,23,0.45)] overflow-hidden animate-modal-card"
      >
        {/* Fixed Executive Gradient Header */}
        <div className="shrink-0 flex items-center justify-between px-6 py-5 bg-linear-to-r from-[#062a5e] via-[#0D80F2] to-[#2563eb] text-white">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-widest mb-1">
              <Sparkles className="w-3 h-3" />
              Dynamic Country Template
            </div>
            <h3 className="text-lg font-medium tracking-wider">
              {isEditing
                ? "Edit Country Questionnaire Format"
                : "Create New Country Questionnaire Format"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 custom-scrollbar">
          {/* Country & Format Title */}
          <div className="relative z-30 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-gray-700">
                  Country *
                </label>
                {formik.values.country.trim() && (
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      isPresetCountry
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {isPresetCountry
                      ? `${formik.values.country.trim()} Banner Auto-Set`
                      : "Global Banner Auto-Set"}
                  </span>
                )}
              </div>
              <CountryDropdown
                value={formik.values.country}
                onChange={(val) => formik.setFieldValue("country", val)}
                onBlur={() => formik.setFieldTouched("country", true)}
                hasError={Boolean(
                  formik.touched.country && formik.errors.country
                )}
              />
              {formik.touched.country && formik.errors.country && (
                <p className="text-[11px] font-medium text-rose-600 mt-1 px-1">
                  {formik.errors.country}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Format Title *
              </label>
              <input
                type="text"
                name="title"
                placeholder="e.g., Germany Standard Recruitment Terms"
                value={formik.values.title}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                className={`w-full px-4 py-2.5 text-sm bg-white rounded-xl shadow-[0_3px_12px_rgba(15,23,42,0.05)] outline-none transition-all ${
                  formik.touched.title && formik.errors.title
                    ? "border border-rose-400 ring-2 ring-rose-400/40"
                    : "border border-gray-200/80 focus:border-[#0D80F2] focus:ring-2 focus:ring-[#0D80F2]/20"
                }`}
              />
              {formik.touched.title && formik.errors.title && (
                <p className="text-[11px] font-medium text-rose-600 mt-1 px-1">
                  {formik.errors.title}
                </p>
              )}
            </div>
          </div>

          {/* Description */}
          <div className="relative z-20">
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold text-gray-700">
                Description (Optional)
              </label>
              <span className="text-[11px] text-gray-400">
                Shown in the center of the client header banner
              </span>
            </div>
            <textarea
              name="description"
              rows={3}
              placeholder="Enter detailed description or instructions shown in the client header banner..."
              value={formik.values.description}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              className="w-full min-h-24 px-4 py-3 text-sm bg-white border border-gray-200/80 rounded-xl shadow-[0_3px_12px_rgba(15,23,42,0.05)] focus:border-[#0D80F2] focus:ring-2 focus:ring-[#0D80F2]/20 outline-none transition-all resize-y leading-relaxed"
            />
            {formik.touched.description && formik.errors.description && (
              <p className="text-[11px] font-medium text-rose-600 mt-1 px-1">
                {formik.errors.description}
              </p>
            )}
          </div>

          {/* Questions List */}
          <div className="relative z-10 pt-1">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-600">
                Questions List ({formik.values.questions.length})
              </span>
              <button
                type="button"
                onClick={handleAddQuestion}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-[#0D80F2] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Question
              </button>
            </div>

            <div className="p-3.5 pb-32 rounded-2xl bg-slate-100/70 border border-gray-200/60 space-y-3">
              {formik.values.questions.map((q, idx) => {
                const questionTouched = Array.isArray(formik.touched.questions)
                  ? formik.touched.questions[idx]
                  : undefined;
                const questionError = Array.isArray(formik.errors.questions)
                  ? (formik.errors.questions[idx] as
                      | { questionText?: string }
                      | undefined)
                  : undefined;
                const hasQError = Boolean(
                  questionTouched?.questionText && questionError?.questionText
                );

                return (
                  <div
                    key={idx}
                    style={{ zIndex: formik.values.questions.length - idx }}
                    className={`relative focus-within:z-40! p-3 rounded-2xl bg-white shadow-[0_4px_14px_rgba(15,23,42,0.05)] transition-shadow ${
                      hasQError
                        ? "border border-rose-300"
                        : "border border-gray-100"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                      <span className="self-start sm:self-center px-2.5 py-1 text-xs font-bold bg-blue-50 text-[#0D80F2] rounded-lg shrink-0">
                        ({q.code})
                      </span>
                      <input
                        type="text"
                        placeholder="Enter question text *"
                        value={q.questionText}
                        onBlur={() =>
                          formik.setFieldTouched(
                            `questions[${idx}].questionText`,
                            true
                          )
                        }
                        onChange={(e) =>
                          handleUpdateQuestion(
                            idx,
                            "questionText",
                            e.target.value
                          )
                        }
                        className={`flex-1 w-full px-3.5 py-2 text-sm bg-slate-50 rounded-xl focus:bg-white outline-none transition-all ${
                          hasQError
                            ? "border border-rose-400 ring-2 ring-rose-400/30"
                            : "border border-gray-200/70 focus:border-[#0D80F2] focus:ring-2 focus:ring-[#0D80F2]/20"
                        }`}
                      />
                      <ShadowDropdown
                        compact
                        value={q.inputType}
                        onChange={(val) =>
                          handleUpdateQuestion(
                            idx,
                            "inputType",
                            val as QuestionInputType
                          )
                        }
                        options={inputTypeOptions}
                        className="w-full sm:w-44 shrink-0"
                      />
                      {formik.values.questions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveQuestion(idx)}
                          className="self-end sm:self-center text-rose-500 hover:text-rose-700 hover:bg-rose-50 p-1.5 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    {hasQError && (
                      <p className="text-[11px] font-medium text-rose-600 mt-1.5 sm:pl-11">
                        {questionError?.questionText}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="shrink-0 px-6 py-4 bg-white border-t border-gray-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-gray-700 transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl bg-[#0D80F2] hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-50 cursor-pointer"
          >
            {isSaving
              ? "Saving Format..."
              : isEditing
              ? "Update Format"
              : "Save Format"}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
};

// ─── Country Banner Header Inside Admin Format Card ───────────────────────────
interface FormatCardBannerProps {
  template: QuestionnaireTemplateItem;
  onToggleStatus: (id: string) => void;
}

const FormatCardBanner: React.FC<FormatCardBannerProps> = ({
  template,
  onToggleStatus,
}) => {
  const [bannerSrc, setBannerSrc] = useState<string>("");

  useEffect(() => {
    const rawCustom = (template as any).bannerImage?.trim();
    const countryKey = (template.country || "").toLowerCase().trim();
    const normalizedKey =
      countryKey === "united arab emirates" ? "uae" : countryKey;

    let candidate = `${PUBLIC_PORTAL_URL}/banners/${normalizedKey}.jpg`;
    if (rawCustom) {
      candidate = rawCustom.startsWith("http")
        ? rawCustom
        : `${PUBLIC_PORTAL_URL}${
            rawCustom.startsWith("/") ? rawCustom : `/${rawCustom}`
          }`;
    }

    const img = new window.Image();
    img.onload = () => setBannerSrc(candidate);
    img.onerror = () => {
      const fallback = `${PUBLIC_PORTAL_URL}/banners/malta.jpg`;
      const fb = new window.Image();
      fb.onload = () => setBannerSrc(fallback);
      fb.onerror = () => setBannerSrc("");
      fb.src = fallback;
    };
    img.src = candidate;
  }, [template]);

  return (
    <div
      className="relative w-full h-36 sm:h-40 rounded-2xl overflow-hidden bg-linear-to-r from-[#062a5e] via-[#0D80F2] to-[#062a5e] bg-cover bg-center shadow-[0_8px_22px_rgba(13,128,242,0.18)] mb-4"
      style={
        bannerSrc ? { backgroundImage: `url('${bannerSrc}')` } : undefined
      }
    >
      {/* Subtle overlay so white text pops while left logo & right landmark stay crisp */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(180deg, rgba(4,24,58,0.28) 0%, rgba(4,24,58,0.58) 100%)",
        }}
      />

      {/* Top Row: Active/Inactive Status Pill */}
      <div className="relative z-10 flex items-center justify-end px-4 pt-3.5">
        <button
          type="button"
          onClick={() => onToggleStatus(template._id)}
          className={`px-3 py-1 rounded-full text-[11px] font-bold backdrop-blur-md transition-all cursor-pointer shadow-xs ${
            template.isActive
              ? "bg-emerald-500/90 text-white hover:bg-emerald-500"
              : "bg-gray-900/60 text-gray-200 hover:bg-gray-900/80"
          }`}
        >
          {template.isActive ? "● Active" : "○ Inactive"}
        </button>
      </div>

      {/* Bottom Title & Stats Overlay */}
      <div className="relative z-10 px-4 pt-4 pb-3.5 flex flex-col justify-end h-[calc(100%-44px)]">
        <h3 className="text-base sm:text-lg font-bold text-white leading-snug drop-shadow-sm line-clamp-1">
          {template.title}
        </h3>
        <div className="flex items-center gap-3 mt-1 text-[11px] font-medium text-blue-100">
          <span>{template.questions.length} Questions</span>
          <span>•</span>
          <span>{template.responsesCount || 0} Responses Received</span>
        </div>
      </div>
    </div>
  );
};

// ─── Main Component ───────────────────────────────────────────────────────────
const ClientQuestionnaire: React.FC = () => {
  const {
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
    createModalOpen,
    setCreateModalOpen,
    creatingTemplate,
    newFormatTitle,
    newFormatCountry,
    newFormatDesc,
    newFormatBanner,
    newQuestions,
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
  } = useClientQuestionnaire();

  const countryOptions: DropdownOption[] = [
    { label: "All Countries", value: "" },
    ...Array.from(new Set(templates.map((t) => t.country))).map((c) => ({
      label: c,
      value: c,
    })),
  ];

  const statusOptions: DropdownOption[] = [
    { label: "All Status", value: "" },
    { label: "New", value: "new" },
    { label: "Reviewed", value: "reviewed" },
  ];

  const inputTypeOptions: DropdownOption[] = [
    { label: "Yes / No", value: "yes_no" },
    { label: "Yes / No / N/A", value: "yes_no_na" },
    { label: "Text Input", value: "text" },
    { label: "Yes/No + Days/Weeks", value: "number_with_unit" },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Smooth Modal Keyframes */}
      <style>{`
        @keyframes modalFadeScale {
          0% {
            opacity: 0;
            transform: translateY(14px) scale(0.96);
          }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        @keyframes backdropFade {
          0% { opacity: 0; }
          100% { opacity: 1; }
        }
        .animate-modal-card {
          animation: modalFadeScale 0.26s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .animate-modal-backdrop {
          animation: backdropFade 0.2s ease-out forwards;
        }
      `}</style>

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/85 backdrop-blur-md p-6 rounded-2xl shadow-[0_8px_28px_rgba(15,23,42,0.05)]">
        <div>
          <h1 className="text-2xl font-semibold tracking-wide text-gray-800">
            Client Initial Terms Questionnaire
          </h1>
          <p className="text-sm font-medium tracking-wide text-gray-500 mt-1">
            Pre-configured country formats for instant WhatsApp sharing &amp;
            management review
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-linear-to-r from-[#0D80F2] to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white text-sm font-semibold shadow-[0_8px_20px_rgba(13,128,242,0.28)] hover:shadow-[0_12px_24px_rgba(13,128,242,0.36)] transition-all duration-200 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Country Format
        </button>
      </div>

      {/* Main Content Card with Smooth Sliding Tabs */}
      <div className="bg-white/75 backdrop-blur-md rounded-3xl shadow-[0_10px_35px_rgba(15,23,42,0.06)] overflow-hidden">
        {/* Animated Tabs Bar */}
        <div className="relative px-6 pt-3 bg-white/60">
          <div className="relative grid grid-cols-2 sm:inline-flex gap-2 sm:gap-8">
            <button
              type="button"
              onClick={() => setActiveTab("formats")}
              className={`pb-3.5 pt-2 px-2 text-sm font-semibold transition-colors duration-300 flex items-center justify-center sm:justify-start gap-2 cursor-pointer ${
                activeTab === "formats"
                  ? "text-[#0D80F2]"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Ready Country Formats ({templates.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("responses")}
              className={`pb-3.5 pt-2 px-2 text-sm font-semibold transition-colors duration-300 flex items-center justify-center sm:justify-start gap-2 cursor-pointer ${
                activeTab === "responses"
                  ? "text-[#0D80F2]"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Client Responses ({totalResponses})</span>
            </button>

            {/* Smooth Sliding Thick Active Line */}
            <span
              className={`absolute bottom-0 h-[3.5px] rounded-full bg-linear-to-r from-[#0D80F2] to-blue-500 shadow-[0_2px_10px_rgba(13,128,242,0.45)] transition-all duration-300 ease-out ${
                activeTab === "formats"
                  ? "left-0 w-1/2 sm:w-53.75"
                  : "left-1/2 sm:left-61.75 w-1/2 sm:w-48.75"
              }`}
            />
          </div>
          <div className="h-px w-full bg-gray-100/80" />
        </div>

        {/* TAB 1: READY COUNTRY FORMATS */}
        {activeTab === "formats" && (
          <div className="p-6">
            {loadingTemplates ? (
              <div className="py-16 flex items-center justify-center">
                <LoadingSpinner />
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
                {templates.map((tpl) => (
                  <div
                    key={tpl._id}
                    className="group rounded-3xl p-5 flex flex-col justify-between bg-white/80 backdrop-blur-lg shadow-[0_12px_32px_-6px_rgba(15,23,42,0.08),0_4px_12px_-2px_rgba(15,23,42,0.04)] hover:shadow-[0_22px_44px_-10px_rgba(13,128,242,0.16)] hover:-translate-y-1 transition-all duration-300"
                  >
                    <div>
                      {/* Dynamic Country Visual Header Banner */}
                      <FormatCardBanner
                        template={tpl}
                        onToggleStatus={handleToggleStatus}
                      />

                      {/* Description */}
                      <p className="text-xs text-gray-500 leading-relaxed mb-4 px-1">
                        {tpl.description ||
                          "Standard initial recruitment & facility terms format."}
                      </p>

                      {/* Spacious Airy Questions Preview List */}
                      <div className="bg-slate-50/75 backdrop-blur-xs rounded-2xl p-3.5 mb-5 max-h-52 overflow-y-auto space-y-2 shadow-[inset_0_2px_8px_rgba(15,23,42,0.03)] custom-scrollbar">
                        {tpl.questions.map((q) => (
                          <div
                            key={q.code}
                            className="flex items-start justify-between gap-3 px-3 py-2 rounded-xl bg-white/85 shadow-[0_2px_6px_rgba(15,23,42,0.03)] hover:shadow-[0_4px_12px_rgba(13,128,242,0.08)] transition-all"
                          >
                            <div className="flex items-start gap-2.5 text-xs text-gray-700 leading-relaxed">
                              <span className="inline-flex items-center justify-center min-w-6.5 px-1.5 py-0.5 rounded-md bg-blue-50 text-[#0D80F2] font-bold text-[11px] shrink-0 mt-0.5">
                                ({q.code})
                              </span>
                              <span className="font-medium">
                                {q.questionText}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Action Buttons Row */}
                    <div className="pt-2 flex flex-wrap items-center gap-2.5">
                      <button
                        disabled={!tpl.isActive}
                        onClick={() => handleShareOnWhatsApp(tpl)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-linear-to-r from-[#25D366] to-[#128C7E] hover:from-[#20bd5a] hover:to-[#0f766a] text-white text-xs font-semibold shadow-[0_6px_18px_rgba(37,211,102,0.28)] hover:shadow-[0_10px_24px_rgba(37,211,102,0.38)] transition-all duration-200 disabled:opacity-50 cursor-pointer"
                      >
                        <WhatsAppIcon className="w-4 h-4" />
                        Share on WhatsApp
                      </button>

                      <button
                        disabled={!tpl.isActive}
                        onClick={() => setPersonalizedModalTpl(tpl)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-linear-to-r from-blue-50 to-indigo-50/90 hover:from-[#0D80F2] hover:to-blue-600 text-[#0D80F2] hover:text-white text-xs font-semibold shadow-[0_4px_14px_rgba(13,128,242,0.12)] hover:shadow-[0_8px_20px_rgba(13,128,242,0.28)] transition-all duration-200 disabled:opacity-50 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Personalized Client Link
                      </button>

                      <button
                        disabled={!tpl.isActive}
                        onClick={() => handleCopyLink(tpl.slug)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-gray-700 text-xs font-semibold shadow-[0_3px_12px_rgba(15,23,42,0.06)] hover:shadow-[0_6px_16px_rgba(15,23,42,0.1)] transition-all duration-200 disabled:opacity-50 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5 text-gray-500" />
                        Copy Link
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(tpl)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-semibold shadow-[0_3px_12px_rgba(245,158,11,0.12)] hover:shadow-[0_6px_16px_rgba(245,158,11,0.2)] transition-all duration-200 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CLIENT RESPONSES TABLE */}
        {activeTab === "responses" && (
          <div className="p-6 space-y-5">
            {/* Google-Style Transparent Capsule Search & Shadowish Dropdown Filters */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <div className="relative flex-1 flex items-center bg-white/85 backdrop-blur-md rounded-full shadow-[0_4px_20px_rgba(15,23,42,0.06)] focus-within:shadow-[0_8px_28px_rgba(13,128,242,0.15)] focus-within:ring-2 focus-within:ring-[#0D80F2]/25 transition-all duration-200">
                <Search className="w-4 h-4 text-[#0D80F2] ml-4 shrink-0" />
                <input
                  type="text"
                  placeholder="Search by Ref ID, uniqueEntityId, Company, Contact Person, or WhatsApp..."
                  value={keyword}
                  onChange={(e) => {
                    setKeyword(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-3.5 py-2.5 text-sm bg-transparent border-0 text-gray-700 placeholder:text-gray-400 outline-none"
                />
                {keyword && (
                  <button
                    type="button"
                    onClick={() => {
                      setKeyword("");
                      setPage(1);
                    }}
                    className="mr-3 p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <ShadowDropdown
                value={countryFilter}
                onChange={(val) => {
                  setCountryFilter(val);
                  setPage(1);
                }}
                options={countryOptions}
                placeholder="All Countries"
                className="w-full sm:w-48"
              />

              <ShadowDropdown
                value={statusFilter}
                onChange={(val) => {
                  setStatusFilter(val);
                  setPage(1);
                }}
                options={statusOptions}
                placeholder="All Status"
                className="w-full sm:w-44"
              />
            </div>

            {/* Borderless Shadowish Table Container */}
            <div className="overflow-x-auto bg-white/90 rounded-2xl shadow-[0_8px_28px_rgba(15,23,42,0.05)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 text-xs font-semibold text-gray-600">
                    <th className="py-3.5 px-4">Ref ID</th>
                    <th className="py-3.5 px-4">Company / Employer</th>
                    <th className="py-3.5 px-4">Contact &amp; WhatsApp</th>
                    <th className="py-3.5 px-4">Position / Country</th>
                    <th className="py-3.5 px-4">Link Type</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Submitted On</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100/80 text-sm">
                  {loadingResponses ? (
                    <tr>
                      <td colSpan={8} className="py-14 text-center">
                        <div className="flex justify-center">
                          <LoadingSpinner />
                        </div>
                      </td>
                    </tr>
                  ) : responses.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-gray-500">
                        No client submissions found yet.
                      </td>
                    </tr>
                  ) : (
                    responses.map((item) => (
                      <tr
                        key={item._id}
                        className="hover:bg-blue-50/30 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono text-xs font-bold text-[#0D80F2]">
                          {item.referenceNo}
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-gray-900">
                          {item.clientDetails.companyName}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-gray-800">
                            {item.clientDetails.contactPerson}
                          </div>
                          <div className="text-xs text-gray-500">
                            {item.clientDetails.whatsappNumber}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="text-gray-800">
                            {item.clientDetails.jobCategory}
                          </div>
                          <span className="inline-block mt-0.5 px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-blue-50 text-[#0D80F2]">
                            {item.country}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-xs capitalize text-gray-600">
                            {item.linkMode}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              item.status === "new"
                                ? "bg-amber-100/90 text-amber-700"
                                : "bg-emerald-100/90 text-emerald-700"
                            }`}
                          >
                            {item.status === "new" ? "New" : "Reviewed"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-gray-500">
                          {new Date(item.submittedAt).toLocaleDateString(
                            "en-IN",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            }
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => handleOpenResponse(item)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0D80F2] hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View Sheet
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2 text-xs text-gray-600">
                <span>
                  Page {page} of {totalPages} ({totalResponses} total)
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="px-3.5 py-1.5 rounded-xl bg-white shadow-sm hover:shadow disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  <button
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="px-3.5 py-1.5 rounded-xl bg-white shadow-sm hover:shadow disabled:opacity-40 cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL 1: PERSONALIZED CLIENT LINK GENERATOR (FORMIK VALIDATED) */}
      {personalizedModalTpl && (
        <PersonalizedLinkModal
          template={personalizedModalTpl}
          onClose={() => setPersonalizedModalTpl(null)}
          onCopyLink={handleCopyLink}
          onShareWhatsApp={handleShareOnWhatsApp}
        />
      )}

      {/* MODAL 2: CREATE / EDIT COUNTRY FORMAT (FORMIK VALIDATED, NO BACKDROP CLOSE) */}
      <CreateCountryFormatModal
        isOpen={createModalOpen}
        isEditing={Boolean(editingTemplateId)}
        isSaving={creatingTemplate}
        initialCountry={newFormatCountry}
        initialTitle={newFormatTitle}
        initialDescription={newFormatDesc}
        initialBanner={newFormatBanner}
        initialQuestions={newQuestions}
        inputTypeOptions={inputTypeOptions}
        onClose={() => setCreateModalOpen(false)}
        onSubmitFormat={handleCreateFormat}
      />

     {/* MODAL 3: CEO / MANAGEMENT FULL SUMMARY SHEET */}
      {selectedResponse &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-9999 bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 overflow-y-auto animate-modal-backdrop">
            <div className="relative my-auto bg-white/95 backdrop-blur-xl rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-[0_28px_75px_rgba(2,6,23,0.45)] overflow-hidden animate-modal-card">
              <div className="flex items-center justify-between px-6 py-4 bg-linear-to-r from-slate-50 to-blue-50/70">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-[#0D80F2]">
                      {selectedResponse.referenceNo}
                    </span>
                    <span className="text-xs font-semibold text-gray-500">
                      {selectedResponse.country} •{" "}
                      {new Date(selectedResponse.submittedAt).toLocaleString(
                        "en-IN"
                      )}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mt-1">
                    {selectedResponse.clientDetails.companyName}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedResponse(null)}
                  className="p-1.5 rounded-full hover:bg-gray-200/70 text-gray-500 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 custom-scrollbar">
                {/* Client Metadata Card */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-blue-50/60 p-4 rounded-2xl shadow-[0_3px_12px_rgba(13,128,242,0.06)] text-xs">
                  <div>
                    <span className="text-gray-500 block">Contact Person</span>
                    <strong className="text-gray-900">
                      {selectedResponse.clientDetails.contactPerson}
                    </strong>
                  </div>
                  <div>
                    <span className="text-gray-500 block">WhatsApp</span>
                    <strong className="text-gray-900">
                      {selectedResponse.clientDetails.whatsappNumber}
                    </strong>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Position / Trade</span>
                    <strong className="text-gray-900">
                      {selectedResponse.clientDetails.jobCategory}
                    </strong>
                  </div>
                  <div>
                    <span className="text-gray-500 block">Email</span>
                    <strong className="text-gray-900">
                      {selectedResponse.clientDetails.email || "N/A"}
                    </strong>
                  </div>
                </div>

                {/* Questions & Answers Sheet */}
                <div className="divide-y divide-gray-100 rounded-2xl shadow-[0_4px_20px_rgba(15,23,42,0.05)] overflow-hidden bg-white">
                  {selectedResponse.answers.map((ans) => (
                    <div
                      key={ans.code}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/80 transition-colors"
                    >
                      <div className="text-sm text-gray-800">
                        <span className="font-bold text-[#0D80F2] mr-1.5">
                          ({ans.code})
                        </span>
                        {ans.questionText}
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        <span
                          className={`px-3 py-1 rounded-lg text-xs font-bold ${
                            ans.answer === "Yes"
                              ? "bg-emerald-100 text-emerald-800"
                              : ans.answer === "No"
                              ? "bg-rose-100 text-rose-800"
                              : "bg-gray-100 text-gray-700"
                          }`}
                        >
                          {ans.answer}
                        </span>
                        {ans.extraDetail && (
                          <span className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-800 shadow-2xs">
                            {ans.extraDetail}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="px-6 py-4 flex flex-wrap justify-end gap-2.5 bg-slate-50/80">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(
                      formatSummaryForCopy(selectedResponse)
                    );
                    toast.success(
                      "Formatted summary copied! Ready to paste on WhatsApp/Email."
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white shadow-sm hover:shadow text-xs font-semibold text-gray-700 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copy WhatsApp Summary
                </button>
                <button
                  onClick={() => handleDownloadOfficialPdf(selectedResponse)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-sm cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Download Official PDF
                </button>
                <button
                  onClick={() => setSelectedResponse(null)}
                  className="px-5 py-2 rounded-xl bg-[#0D80F2] text-white text-xs font-semibold shadow-sm cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};

export default ClientQuestionnaire;