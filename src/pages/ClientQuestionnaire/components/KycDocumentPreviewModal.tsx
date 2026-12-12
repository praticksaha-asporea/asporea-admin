import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import {
  Download,
  ExternalLink,
  FileText,
  Printer,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { KycUploadedDocItem } from "../../../types/responses/kyc/kyc.responses";
import { AsporeaLoader } from "../../../components/common/AsporeaLoader";

export type PreviewDocKey =
  | "registrationCert"
  | "commercialLicense"
  | "taxCert"
  | "ownerIdDoc";

export interface PreviewDocumentItem {
  key: PreviewDocKey;
  title: string;
  referenceCode: string;
  file: KycUploadedDocItem | null | undefined;
}

interface KycDocumentPreviewModalProps {
  isOpen: boolean;
  originRect: DOMRect | null;
  documents: PreviewDocumentItem[];
  activeKey: PreviewDocKey;
  companyName: string;
  applicationRefNo: string;
  onSelectDoc: (key: PreviewDocKey) => void;
  onClose: () => void;
}

let BACKEND_BASE_URL = (import.meta as any).env?.VITE_BACKEND_BASE_URL;
if (!BACKEND_BASE_URL || BACKEND_BASE_URL === "undefined") {
  BACKEND_BASE_URL = "http://localhost:3000";
}

const resolveFileSrc = (path: string | undefined): string => {
  if (!path) return "";

  if (
    path.startsWith("data:") ||
    path.startsWith("http://") ||
    path.startsWith("https://")
  ) {
    return path;
  }

  const cleanPath = path.startsWith("/") ? path.slice(1) : path;
  return `${BACKEND_BASE_URL}/api/files/${cleanPath}`;
};

function resolveFileUrl(file: KycUploadedDocItem | null | undefined): string | null {
  const raw = file?.fileUrl || file?.url || file?.path;
  const resolved = resolveFileSrc(raw);
  return resolved || null;
}

function isPdfDoc(
  file: KycUploadedDocItem | null | undefined,
  url: string | null,
): boolean {
  if (file?.mimeType?.toLowerCase().includes("pdf")) return true;
  const checkStr = (url || file?.originalName || file?.fileName || "").toLowerCase();
  return /\.pdf(\?|#|$)/i.test(checkStr);
}

export const KycDocumentPreviewModal: React.FC<KycDocumentPreviewModalProps> = ({
  isOpen,
  originRect,
  documents,
  activeKey,
  companyName,
  applicationRefNo,
  onSelectDoc,
  onClose,
}) => {
  const [shouldRender, setShouldRender] = useState(false);
  const [isAnimatingIn, setIsAnimatingIn] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);
  const [mediaLoading, setMediaLoading] = useState(true);
  const [mediaError, setMediaError] = useState(false);
  const [downloading, setDownloading] = useState(false);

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
      const timer = setTimeout(() => setShouldRender(false), 290);
      return () => clearTimeout(timer);
    }
  }, [isOpen, shouldRender]);

  useEffect(() => {
    setZoom(100);
    setRotation(0);
    setMediaLoading(true);
    setMediaError(false);
  }, [activeKey, isOpen]);

  const activeIndex = useMemo(() => {
    const idx = documents.findIndex((d) => d.key === activeKey);
    return idx >= 0 ? idx : 0;
  }, [documents, activeKey]);

  const activeDoc = documents[activeIndex] || documents[0];
  const resolvedUrl = useMemo(() => resolveFileUrl(activeDoc?.file), [activeDoc?.file]);
  const isPdf = useMemo(
    () => isPdfDoc(activeDoc?.file, resolvedUrl),
    [activeDoc?.file, resolvedUrl],
  );

  const closedTransform = useMemo(() => {
    if (typeof window === "undefined" || !originRect) {
      return "translate3d(0px, 24px, 0px) scale(0.88)";
    }
    const btnCenterX = originRect.left + originRect.width / 2;
    const btnCenterY = originRect.top + originRect.height / 2;
    const deltaX = Math.round(btnCenterX - window.innerWidth / 2);
    const deltaY = Math.round(btnCenterY - window.innerHeight / 2);
    return `translate3d(${deltaX}px, ${deltaY}px, 0px) scale(0.06)`;
  }, [originRect]);

  const handlePrevDoc = useCallback(() => {
    if (documents.length <= 1) return;
    const prevIdx = (activeIndex - 1 + documents.length) % documents.length;
    onSelectDoc(documents[prevIdx].key);
  }, [activeIndex, documents, onSelectDoc]);

  const handleNextDoc = useCallback(() => {
    if (documents.length <= 1) return;
    const nextIdx = (activeIndex + 1) % documents.length;
    onSelectDoc(documents[nextIdx].key);
  }, [activeIndex, documents, onSelectDoc]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft") handlePrevDoc();
      else if (e.key === "ArrowRight") handleNextDoc();
      else if (!isPdf && (e.key === "+" || e.key === "="))
        setZoom((z) => Math.min(200, z + 25));
      else if (!isPdf && e.key === "-") setZoom((z) => Math.max(50, z - 25));
      else if (!isPdf && e.key.toLowerCase() === "r")
        setRotation((r) => (r + 90) % 360);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, isPdf, onClose, handlePrevDoc, handleNextDoc]);

  const handlePrint = () => {
    if (!resolvedUrl) {
      toast.error("Document URL not available");
      return;
    }

    if (isPdf) {
      const win = window.open(resolvedUrl, "_blank", "noopener,noreferrer");
      if (win) toast.success("Opened PDF in print-ready viewer");
      else toast.error("Please allow popups to print PDF");
      return;
    }

    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      return;
    }

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${applicationRefNo} - ${activeDoc.title}</title>
          <style>
            @page { margin: 14mm; }
            body { font-family: system-ui, sans-serif; color: #191C21; margin: 0; }
            .header { border-bottom: 1.5px solid #E2E8F0; padding-bottom: 10px; margin-bottom: 16px; display: flex; justify-content: space-between; }
            .title { font-size: 16px; font-weight: 700; color: #003B7B; margin: 0; }
            .meta { font-size: 12px; color: #475569; margin-top: 4px; }
            .wrap { text-align: center; }
            img { max-width: 100%; max-height: 82vh; object-fit: contain; transform: rotate(${rotation}deg); }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <p class="title">${activeDoc.title}</p>
              <p class="meta">${companyName} · Ref: ${applicationRefNo} · ${activeDoc.referenceCode}</p>
            </div>
            <div class="meta">Asporea Admin Compliance</div>
          </div>
          <div class="wrap"><img id="print-img" src="${resolvedUrl}" /></div>
          <script>
            const img = document.getElementById("print-img");
            img.onload = () => setTimeout(() => { window.focus(); window.print(); }, 150);
            img.onerror = () => window.print();
          </script>
        </body>
      </html>
    `);
    doc.close();
    setTimeout(() => {
      if (document.body.contains(iframe)) document.body.removeChild(iframe);
    }, 60_000);
  };

  const handleDownload = async () => {
    if (!resolvedUrl || downloading) return;
    setDownloading(true);
    const ext = isPdf ? "pdf" : resolvedUrl.split(".").pop()?.split("?")[0] || "jpg";
    const safeTitle = activeDoc.title.replace(/[^a-zA-Z0-9]+/g, "_");
    const filename = `${applicationRefNo}_${safeTitle}.${ext}`;

    try {
      const response = await fetch(resolvedUrl, { credentials: "include" });
      if (!response.ok) throw new Error("Fetch failed");
      const blob = await response.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(blobUrl);
      toast.success(`Downloaded ${filename}`);
    } catch {
      const a = document.createElement("a");
      a.href = resolvedUrl;
      a.download = filename;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setDownloading(false);
    }
  };

  if (!shouldRender) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-70 flex items-center justify-center p-3 sm:p-6"
    >
      {/* Blurred Backdrop (Outside click close disabled) */}
      <div
        style={{ transition: "opacity 280ms cubic-bezier(0.22, 1, 0.36, 1)" }}
        className={`fixed inset-0 bg-slate-950/55 backdrop-blur-md ${
          isAnimatingIn ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Morphing Modal Window */}
      <div
        style={{
          transform: isAnimatingIn
            ? "translate3d(0px, 0px, 0px) scale(1)"
            : closedTransform,
          opacity: isAnimatingIn ? 1 : 0,
          transition: isAnimatingIn
            ? "transform 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 220ms ease-out"
            : "transform 270ms cubic-bezier(0.4, 0, 0.2, 1), opacity 220ms ease-in",
          willChange: "transform, opacity",
        }}
        className="relative z-10 w-full max-w-260 h-[88vh] max-h-212.5 bg-white rounded-3xl shadow-2xl flex flex-col overflow-hidden border border-gray-100"
      >
        {/* Header */}
        <div className="px-5 py-3.5 bg-white border-b border-gray-100 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="min-w-0 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0D80F2] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold text-gray-900 truncate">
                  {activeDoc?.title}
                </h3>
                <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-[#003B7B] font-mono text-xs font-bold">
                  {activeDoc?.referenceCode}
                </span>
              </div>
              <p className="text-xs text-gray-500 truncate mt-0.5">
                {companyName} · <span className="font-mono font-semibold">{applicationRefNo}</span>
              </p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            {!isPdf && resolvedUrl && (
              <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-full">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(50, z - 25))}
                  disabled={zoom <= 50}
                  title="Zoom Out (-)"
                  className="w-7 h-7 rounded-full bg-white text-gray-700 flex items-center justify-center shadow-xs disabled:opacity-40 hover:text-[#0D80F2]"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(100);
                    setRotation(0);
                  }}
                  title="Reset View"
                  className="px-2 text-xs font-mono font-bold text-[#003B7B]"
                >
                  {zoom}%
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(200, z + 25))}
                  disabled={zoom >= 200}
                  title="Zoom In (+)"
                  className="w-7 h-7 rounded-full bg-white text-gray-700 flex items-center justify-center shadow-xs disabled:opacity-40 hover:text-[#0D80F2]"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  title="Rotate 90° (R)"
                  className="w-7 h-7 rounded-full bg-white text-gray-700 flex items-center justify-center shadow-xs hover:text-[#0D80F2] ml-0.5"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handlePrint}
              disabled={!resolvedUrl}
              className="h-9 px-3.5 rounded-full bg-gray-100 text-gray-800 text-xs font-semibold hover:bg-blue-50 hover:text-[#0D80F2] disabled:opacity-40 flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              disabled={!resolvedUrl || downloading}
              className="h-9 px-3.5 rounded-full bg-[#0D80F2] text-white text-xs font-semibold shadow-sm shadow-blue-200 hover:bg-blue-600 disabled:opacity-40 flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{downloading ? "Saving..." : "Download"}</span>
            </button>

            {resolvedUrl && (
              <a
                href={resolvedUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open in New Tab"
                className="w-9 h-9 rounded-full bg-gray-100 text-gray-600 hover:text-[#0D80F2] flex items-center justify-center"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close document preview"
              className="w-9 h-9 rounded-full bg-red-50 text-red-600 hover:bg-red-100 flex items-center justify-center ml-1 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Document Switcher Sub-Bar */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-gray-100 flex items-center justify-between gap-3 overflow-x-auto shrink-0">
          <div className="flex items-center gap-1.5">
            {documents.map((doc) => {
              const active = doc.key === activeDoc?.key;
              const available = Boolean(resolveFileUrl(doc.file));
              return (
                <button
                  key={doc.key}
                  type="button"
                  onClick={() => onSelectDoc(doc.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    active
                      ? "bg-white text-[#0D80F2] shadow-sm"
                      : "text-gray-600 hover:text-[#0D80F2]"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      available ? "bg-emerald-500" : "bg-gray-300"
                    }`}
                  />
                  <span>{doc.title}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handlePrevDoc}
              className="px-2.5 py-1 rounded-lg bg-white text-xs font-semibold text-gray-600 shadow-xs hover:text-[#0D80F2]"
            >
              ← Prev
            </button>
            <button
              type="button"
              onClick={handleNextDoc}
              className="px-2.5 py-1 rounded-lg bg-white text-xs font-semibold text-gray-600 shadow-xs hover:text-[#0D80F2]"
            >
              Next →
            </button>
          </div>
        </div>

        {/* Preview Canvas */}
        <div className="relative flex-1 bg-slate-100/80 overflow-auto flex items-center justify-center p-4 sm:p-6">
          {!resolvedUrl ? (
            <div className="bg-white rounded-2xl p-8 text-center shadow-sm max-w-md">
              <p className="text-base font-bold text-gray-900">Document File Unavailable</p>
              <p className="text-xs text-gray-500 mt-1.5">
                No uploaded file path was linked to <strong>{activeDoc?.title}</strong>.
              </p>
            </div>
          ) : isPdf ? (
            <div className="w-full h-full bg-white rounded-2xl shadow-sm overflow-hidden relative">
              {mediaLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-white z-10">
                  <AsporeaLoader size="sm" />
                </div>
              )}
              <iframe
                key={resolvedUrl}
                src={resolvedUrl}
                title={activeDoc.title}
                onLoad={() => setMediaLoading(false)}
                className="w-full h-full border-0"
              />
            </div>
          ) : mediaError ? (
            <div className="bg-white rounded-2xl p-8 text-center shadow-sm max-w-md">
              <p className="text-base font-bold text-red-600">Unable to render preview</p>
              <a
                href={resolvedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-4 px-4 py-2 rounded-full bg-[#0D80F2] text-white text-xs font-semibold"
              >
                Open Original File
              </a>
            </div>
          ) : (
            <div className="min-h-full min-w-full flex items-center justify-center">
              <img
                key={resolvedUrl}
                src={resolvedUrl}
                alt={activeDoc.title}
                onLoad={() => setMediaLoading(false)}
                onError={() => {
                  setMediaLoading(false);
                  setMediaError(true);
                }}
                style={{
                  transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                  transition: "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className="max-h-[70vh] max-w-full object-contain rounded-xl shadow-md bg-white select-none"
              />
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};