import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { CheckCircle2, ShieldAlert, X } from "lucide-react";
import type { KycRequestItem } from "../../../types/responses/kyc/kyc.responses";
import {
  KycDocumentPreviewModal,
  type PreviewDocKey,
  type PreviewDocumentItem,
} from "./KycDocumentPreviewModal";
import { AsporeaLoader } from "../../../components/common/AsporeaLoader";

interface KycVerificationDrawerProps {
  isOpen: boolean;
  loading: boolean;
  record: KycRequestItem | null;
  actionLoading: boolean;
  onClose: () => void;
  onApprove: (recordId: string) => Promise<void>;
  onReject: (recordId: string, reason: string) => Promise<void>;
}

export const KycVerificationDrawer: React.FC<KycVerificationDrawerProps> = ({
  isOpen,
  loading,
  record,
  actionLoading,
  onClose,
  onApprove,
  onReject,
}) => {
  const [shouldRender, setShouldRender] = useState(false);
  const [isAnimatingIn, setIsAnimatingIn] = useState(false);

  const [showRejectBox, setShowRejectBox] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const rejectInputRef = useRef<HTMLTextAreaElement | null>(null);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewDocKey, setPreviewDocKey] =
    useState<PreviewDocKey>("registrationCert");
  const [previewOriginRect, setPreviewOriginRect] = useState<DOMRect | null>(
    null,
  );

  // Smooth slide-in & slide-out lifecycle
  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      setIsAnimatingIn(false);

      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setIsAnimatingIn(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        if (raf2) cancelAnimationFrame(raf2);
      };
    } else if (shouldRender) {
      setIsAnimatingIn(false);
      setPreviewOpen(false);
      const timer = setTimeout(() => setShouldRender(false), 280);
      return () => clearTimeout(timer);
    }
  }, [isOpen, shouldRender]);

  // Lock background page scroll while drawer is open
  useEffect(() => {
    if (!shouldRender) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [shouldRender]);

  useEffect(() => {
    setShowRejectBox(false);
    setRejectReason(record?.rejectionReason ?? "");
  }, [record?.id, record?.rejectionReason]);

  const handleOpenReject = () => {
    setShowRejectBox(true);
    setTimeout(() => rejectInputRef.current?.focus(), 20);
  };

  const handleConfirmReject = async () => {
    if (!record) return;
    if (!rejectReason.trim()) {
      toast.error("Please specify a compliance rejection reason first");
      rejectInputRef.current?.focus();
      return;
    }
    await onReject(record.id, rejectReason.trim());
    setShowRejectBox(false);
  };

  const handleOpenPreview = (
    e: React.MouseEvent<HTMLButtonElement>,
    key: PreviewDocKey,
  ) => {
    setPreviewOriginRect(e.currentTarget.getBoundingClientRect());
    setPreviewDocKey(key);
    setPreviewOpen(true);
  };

  const previewDocuments: PreviewDocumentItem[] = useMemo(() => {
    if (!record) return [];
    return [
      {
        key: "registrationCert",
        title: "Registration Certificate",
        referenceCode: record.docReg,
        file: record.docs?.registrationCert,
      },
      {
        key: "commercialLicense",
        title: "Commercial License",
        referenceCode: record.docLic,
        file: record.docs?.commercialLicense,
      },
      {
        key: "taxCert",
        title: "Tax Certificate",
        referenceCode: record.docTax,
        file: record.docs?.taxCert,
      },
      {
        key: "ownerIdDoc",
        title: `${record.ownerDocType || "Owner ID"} Copy`,
        referenceCode: `ID: ${record.ownerIdNum}`,
        file: record.docs?.ownerIdDoc,
      },
    ];
  }, [record]);

  if (!shouldRender || typeof document === "undefined") return null;

  return createPortal(
    <>
      {/* Full-Viewport Backdrop (covers Sidebar & Top Navbar; outside click disabled) */}
      <div
        style={{ transition: "opacity 260ms cubic-bezier(0.22, 1, 0.36, 1)" }}
        className={`fixed inset-0 z-60 bg-slate-950/40 backdrop-blur-[3px] flex justify-end ${
          isAnimatingIn ? "opacity-100" : "opacity-0"
        }`}
      >
        <aside
          role="dialog"
          aria-modal="true"
          style={{
            transform: isAnimatingIn ? "translateX(0%)" : "translateX(100%)",
            transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className="w-full max-w-140 h-full bg-white shadow-2xl flex flex-col justify-between overflow-hidden"
        >
         {loading && !record ? (
            <div className="h-full flex flex-col">
              <div className="px-6 pt-5 pb-3 flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close verification drawer"
                  className="w-9 h-9 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center hover:bg-gray-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 flex items-center justify-center">
                <AsporeaLoader size="md" />
              </div>
            </div>
          ) : (
            record && (
              <>
                {/* Drawer Header */}
                <div className="px-6 pt-5 pb-4 bg-white border-b border-gray-100 flex items-start justify-between gap-4 shrink-0">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-[#003B7B] font-mono text-xs font-bold">
                        {record.id}
                      </span>

                      {record.status === "Approved" ? (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                          Approved
                        </span>
                      ) : record.status === "Rejected" ? (
                        <span className="px-2.5 py-1 rounded-full bg-red-50 text-red-700 text-xs font-semibold">
                          Rejected
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-semibold">
                          Pending Review
                        </span>
                      )}

                      {loading && (
                        <span className="text-xs text-gray-400">Syncing...</span>
                      )}
                    </div>

                    <h2 className="text-xl font-bold text-gray-900 mt-2 truncate">
                      {record.company}
                    </h2>

                    {record.status === "Approved" && (
                      <p className="mt-1.5 font-mono text-xs font-bold text-emerald-700 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Issued Entity ID: {record.entityId}</span>
                      </p>
                    )}

                    {record.status === "Rejected" && record.rejectionReason && (
                      <p className="mt-1.5 text-xs font-medium text-red-600 flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        <span>Rejection Reason: {record.rejectionReason}</span>
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close verification drawer"
                    className="w-9 h-9 rounded-full bg-gray-100 text-gray-700 flex items-center justify-center shrink-0 hover:bg-gray-200 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Scrollable Drawer Body */}
                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                  {/* Section 1: Organization & SPOC Summary */}
                  <section className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#003B7B] mb-3">
                      Organization &amp; SPOC Summary
                    </h3>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs">
                      <div>
                        <p className="text-gray-500 font-medium">Registration Type</p>
                        <p className="font-semibold text-gray-900 mt-0.5">{record.type}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 font-medium">Ownership</p>
                        <p className="font-semibold text-gray-900 mt-0.5">{record.ownership}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 font-medium">Jurisdiction / Country</p>
                        <p className="font-semibold text-gray-900 mt-0.5">{record.country}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 font-medium">Official Email</p>
                        <p className="font-semibold text-gray-900 mt-0.5 truncate">{record.email}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 font-medium">Official Website</p>
                        <p className="font-semibold text-[#0D80F2] mt-0.5 truncate">{record.website}</p>
                      </div>
                      <div>
                        <p className="text-gray-500 font-medium">SPOC Contact</p>
                        <p className="font-semibold text-gray-900 mt-0.5">
                          {record.spoc} · {record.spocPhone}
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Section 2: Corporate & Tax Documents */}
                  <section>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#003B7B] mb-3">
                      Corporate &amp; Tax Documents Verification
                    </h3>
                    <div className="space-y-2.5">
                      {[
                        {
                          key: "registrationCert" as PreviewDocKey,
                          label: "Company Registration Certificate",
                          value: record.docReg,
                        },
                        {
                          key: "commercialLicense" as PreviewDocKey,
                          label: "Commercial / Business License",
                          value: record.docLic,
                        },
                        {
                          key: "taxCert" as PreviewDocKey,
                          label: "Tax Registration Certificate",
                          value: record.docTax,
                        },
                      ].map((doc) => (
                        <div
                          key={doc.key}
                          className="bg-white rounded-2xl p-3.5 border border-gray-100 shadow-xs flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-gray-900">{doc.label}</p>
                            <p className="font-mono text-xs text-gray-500 mt-0.5">{doc.value}</p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => handleOpenPreview(e, doc.key)}
                            className="px-3.5 py-1.5 rounded-full bg-blue-50 text-[#0D80F2] text-xs font-semibold whitespace-nowrap hover:bg-[#0D80F2] hover:text-white active:scale-95 transition-all"
                          >
                            Preview Doc
                          </button>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Section 3: Owner Identity KYC */}
                  <section>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#003B7B] mb-3">
                      Owner Identity KYC Verification
                    </h3>
                    <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex items-center justify-between gap-4">
                      <div className="min-w-0 space-y-1">
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                          {record.ownerNationality}
                        </span>
                        <p className="text-sm font-bold text-gray-900">{record.ownerName}</p>
                        <p className="text-xs text-gray-500">
                          Document Type:{" "}
                          <span className="font-semibold text-gray-900">{record.ownerDocType}</span>
                        </p>
                        <p className="font-mono text-xs font-bold text-[#003B7B]">
                          ID Number: {record.ownerIdNum}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleOpenPreview(e, "ownerIdDoc")}
                        className="px-3.5 py-2 rounded-full bg-blue-50 text-[#0D80F2] text-xs font-semibold whitespace-nowrap hover:bg-[#0D80F2] hover:text-white active:scale-95 transition-all shrink-0"
                      >
                        Preview ID Copy
                      </button>
                    </div>
                  </section>

                  {/* Rejection Reason Input Box */}
                  {showRejectBox && (
                    <section className="bg-red-50/70 rounded-2xl p-4 border border-red-100 space-y-3">
                      <label
                        htmlFor="admin-reject-reason"
                        className="block text-xs font-bold text-red-700"
                      >
                        Compliance Rejection Reason (sent to SPOC)
                      </label>
                      <textarea
                        id="admin-reject-reason"
                        ref={rejectInputRef}
                        rows={2}
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Specify missing certificate or ID discrepancy..."
                        className="w-full rounded-xl bg-white p-3 text-xs text-gray-900 border border-red-200 focus:outline-none focus:ring-2 focus:ring-red-500"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={() => setShowRejectBox(false)}
                          className="px-3.5 py-1.5 rounded-full bg-white text-gray-600 text-xs font-semibold border border-gray-200 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={actionLoading}
                          onClick={handleConfirmReject}
                          className="px-4 py-1.5 rounded-full bg-red-600 text-white text-xs font-semibold disabled:opacity-50"
                        >
                          {actionLoading ? "Saving..." : "Confirm Rejection"}
                        </button>
                      </div>
                    </section>
                  )}
                </div>

                {/* Sticky Footer */}
                <div className="px-6 py-4 bg-white border-t border-gray-100 flex items-center justify-between gap-3 shrink-0">
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={handleOpenReject}
                    className="h-10 px-5 rounded-full bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 transition-colors disabled:opacity-50"
                  >
                    Reject
                  </button>

                  <button
                    type="button"
                    disabled={actionLoading || record.status === "Approved"}
                    onClick={() => onApprove(record.id)}
                    className="h-10 px-6 rounded-full bg-[#0D80F2] text-white text-xs font-semibold shadow-md shadow-blue-200 hover:bg-blue-600 transition-colors disabled:opacity-60"
                  >
                    {actionLoading
                      ? "Issuing Entity ID..."
                      : record.status === "Approved"
                        ? `Approved (${record.entityId})`
                        : "Approve & Issue Entity ID"}
                  </button>
                </div>
              </>
            )
          )}
        </aside>
      </div>

      {record && (
        <KycDocumentPreviewModal
          isOpen={previewOpen}
          originRect={previewOriginRect}
          documents={previewDocuments}
          activeKey={previewDocKey}
          companyName={record.company}
          applicationRefNo={record.id}
          onSelectDoc={setPreviewDocKey}
          onClose={() => setPreviewOpen(false)}
        />
      )}
    </>,
    document.body,
  );
};