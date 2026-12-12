import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useSearchParams } from "react-router-dom";
import {
  Building2,
  Check,
  ChevronDown,
  Globe,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useKycRequests } from "./useKycRequests";
import type {
  KycStatusFilter,
  KycTypeFilter,
} from "../../types/payloads/kyc/kyc.payloads";
import { KycVerificationDrawer } from "./components/KycVerificationDrawer";
import { AsporeaLoader } from "../../components/common/AsporeaLoader";

const KYC_GRID_LAYOUT =
  "lg:grid-cols-[minmax(135px,1.25fr)_minmax(170px,1.8fr)_minmax(125px,1.2fr)_minmax(95px,0.95fr)_minmax(150px,1.4fr)_minmax(100px,0.9fr)_136px]";

type TabButtonMap = Map<KycStatusFilter, HTMLButtonElement | null>;
type TimerHandle = ReturnType<typeof setTimeout>;

interface CapsuleOption<T extends string> {
  value: T;
  label: string;
  badge?: string;
}

function AdminCapsuleSelect<T extends string>({
  ariaLabel,
  value,
  options,
  onChange,
  icon,
}: {
  ariaLabel: string;
  value: T;
  options: CapsuleOption<T>[];
  onChange: (val: T) => void;
  icon: React.ReactNode;
}) {
  const [open, setOpen] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const selected = options.find((o) => o.value === value) || options[0];
  const isFiltered = value !== "all";

  useEffect(() => {
    if (!open) return;

    const onOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };

    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  return (
    <div ref={dropdownRef} className="relative inline-block">
      <button
        type="button"
        aria-label={ariaLabel}
        onClick={() => setOpen((prev) => !prev)}
        className={`h-10 px-4 rounded-full text-xs font-semibold flex items-center gap-2 whitespace-nowrap transition-all duration-200 ${
          isFiltered || open
            ? "bg-blue-50 text-[#0D80F2] ring-1 ring-blue-200 shadow-xs"
            : "bg-slate-50 text-gray-700 hover:bg-blue-50/60 hover:text-[#0D80F2] border border-gray-200/80"
        }`}
      >
        <span
          className={isFiltered || open ? "text-[#0D80F2]" : "text-gray-500"}
        >
          {icon}
        </span>
        <span>{selected.label}</span>
        {isFiltered && (
          <span className="w-1.5 h-1.5 rounded-full bg-[#0D80F2]" />
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 ${
            open ? "rotate-180 text-[#0D80F2]" : "text-gray-400"
          }`}
        />
      </button>

      <div
        style={{
          transition:
            "opacity 180ms cubic-bezier(0.22, 1, 0.36, 1), transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className={`absolute right-0 top-full mt-2 z-30 min-w-48.75 rounded-2xl bg-white/95 backdrop-blur-md p-1.5 shadow-xl border border-gray-100 origin-top-right ${
          open
            ? "opacity-100 scale-100 translate-y-0 pointer-events-auto"
            : "opacity-0 scale-95 -translate-y-1.5 pointer-events-none"
        }`}
      >
        <div className="space-y-1">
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
                className={`w-full px-3.5 py-2 rounded-full text-left text-xs flex items-center justify-between gap-3 transition-all ${
                  isSelected
                    ? "bg-blue-50 text-[#0D80F2] font-semibold"
                    : "text-gray-700 font-medium hover:bg-slate-50 hover:text-[#0D80F2]"
                }`}
              >
                <span>{opt.label}</span>
                {isSelected ? (
                  <span className="w-4 h-4 rounded-full bg-[#0D80F2] text-white flex items-center justify-center">
                    <Check className="w-2.5 h-2.5 stroke-3" />
                  </span>
                ) : opt.badge ? (
                  <span className="text-[10px] font-mono text-gray-400">
                    {opt.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

const KycRequests: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialStatus = searchParams.get("status") as KycStatusFilter | null;

  const [statusFilter, setStatusFilter] = useState<KycStatusFilter>(
    initialStatus &&
      ["all", "Pending", "Approved", "Rejected"].includes(initialStatus)
      ? initialStatus
      : "Pending",
  );
  const [typeFilter, setTypeFilter] = useState<KycTypeFilter>("all");
  const [countryFilter, setCountryFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const {
    records,
    stats,
    loading,
    error,
    refetch,
    isDrawerOpen,
    drawerLoading,
    activeRecord,
    actionLoading,
    openDrawer,
    closeDrawer,
    approveRecord,
    rejectRecord,
  } = useKycRequests({
    status: statusFilter,
    type: typeFilter,
    country: countryFilter,
    search: searchQuery,
  });

  const statusTabs: { value: KycStatusFilter; label: string }[] = [
    { value: "all", label: `All ${stats.total}` },
    { value: "Pending", label: `Pending Review ${stats.pending}` },
    { value: "Approved", label: `Approved ${stats.approved}` },
    { value: "Rejected", label: `Rejected ${stats.rejected}` },
  ];

  // Liquid Sliding Pill Geometry
  const tabContainerRef = useRef<HTMLDivElement>(null);
  const tabBtnRefs = useRef<TabButtonMap>(new Map());
  const glideTimerRef = useRef<TimerHandle | null>(null);

  const [pill, setPill] = useState<{
    left: number;
    top: number;
    width: number;
    height: number;
    ready: boolean;
  }>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false,
  });
  const [isGliding, setIsGliding] = useState<boolean>(false);

  const measureTab = useCallback(() => {
    const btn = tabBtnRefs.current.get(statusFilter);
    if (!btn) return;
    setPill({
      left: btn.offsetLeft,
      top: btn.offsetTop,
      width: btn.offsetWidth,
      height: btn.offsetHeight,
      ready: true,
    });
  }, [statusFilter]);

  useLayoutEffect(() => {
    measureTab();
  }, [measureTab, stats]);

  useEffect(() => {
    const container = tabContainerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;

    const obs = new ResizeObserver(() => measureTab());
    obs.observe(container);
    tabBtnRefs.current.forEach((btn: HTMLButtonElement | null) => {
      if (btn) obs.observe(btn);
    });

    return () => obs.disconnect();
  }, [measureTab, stats]);

  useEffect(() => {
    return () => {
      if (glideTimerRef.current) clearTimeout(glideTimerRef.current);
    };
  }, []);

  const handleStatusChange = (val: KycStatusFilter) => {
    if (val === statusFilter) return;
    setIsGliding(true);
    if (glideTimerRef.current) clearTimeout(glideTimerRef.current);
    glideTimerRef.current = setTimeout(() => setIsGliding(false), 260);
    setStatusFilter(val);
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-400 mx-auto">
      {/* Page Header + Search */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#0D80F2] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              Employer &amp; Agency KYC Requests
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              Verify corporate compliance documents and issue unique Entity IDs
            </p>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72.5">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search KYC-2026-..., Company, Reg No..."
            className="w-full h-10 pl-10 pr-4 rounded-full bg-slate-50 text-xs text-gray-900 placeholder-gray-400 border border-gray-200/80 focus:outline-none focus:ring-2 focus:ring-[#0D80F2] focus:bg-white transition-all"
          />
        </div>
      </div>

      {/* Filter Bar */}
      <section className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex flex-wrap items-center justify-between gap-4">
        {/* Liquid Water-Drop Status Tabs */}
        <div
          ref={tabContainerRef}
          role="tablist"
          className="relative flex flex-wrap items-center gap-1.5 bg-slate-100/90 p-1.5 rounded-2xl select-none"
        >
          {pill.ready && (
            <span
              aria-hidden="true"
              style={{
                width: `${pill.width}px`,
                height: `${pill.height}px`,
                transform: `translate3d(${pill.left}px, ${pill.top}px, 0) ${
                  isGliding ? "scaleX(1.07) scaleY(0.92)" : "scaleX(1) scaleY(1)"
                }`,
                transition: [
                  "transform 380ms cubic-bezier(0.34, 1.42, 0.64, 1)",
                  "width 340ms cubic-bezier(0.34, 1.35, 0.64, 1)",
                  "height 280ms ease-out",
                ].join(", "),
              }}
              className="pointer-events-none absolute left-0 top-0 z-0 rounded-xl bg-white shadow-sm"
            />
          )}

          {statusTabs.map((tab) => {
            const isActive = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                ref={(el: HTMLButtonElement | null) => {
                  tabBtnRefs.current.set(tab.value, el);
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleStatusChange(tab.value)}
                className={`relative z-10 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? "text-[#0D80F2]"
                    : "text-gray-600 hover:text-[#0D80F2]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Capsule Type & Country Dropdowns */}
        <div className="flex flex-wrap items-center gap-3">
          <AdminCapsuleSelect<KycTypeFilter>
            ariaLabel="Filter by Entity Type"
            value={typeFilter}
            onChange={(val) => setTypeFilter(val)}
            icon={<Building2 className="w-4 h-4" />}
            options={[
              { value: "all", label: "All Types" },
              { value: "Employer", label: "Employer", badge: "EMP" },
              { value: "Agency", label: "Agency", badge: "AGY" },
              { value: "Outsourcing", label: "Outsourcing", badge: "OUT" },
            ]}
          />

          <AdminCapsuleSelect<string>
            ariaLabel="Filter by Country"
            value={countryFilter}
            onChange={(val) => setCountryFilter(val)}
            icon={<Globe className="w-4 h-4" />}
            options={[
              { value: "all", label: "All Countries" },
              { value: "Malta", label: "Malta", badge: "MT" },
              { value: "India", label: "India", badge: "IN" },
              { value: "International", label: "International", badge: "GLB" },
            ]}
          />
        </div>
      </section>

      {/* Column Headers */}
      <div
        className={`hidden lg:grid ${KYC_GRID_LAYOUT} gap-3 px-4 text-[11px] font-bold uppercase tracking-wider text-gray-500`}
      >
        <div>Ref &amp; Entity ID</div>
        <div>Company &amp; Reg No</div>
        <div>Classification</div>
        <div>SPOC</div>
        <div>Verification Readiness</div>
        <div>Status</div>
        <div className="text-right">Action</div>
      </div>

      {/* Data Rows */}
      <div className="space-y-3">
      {loading ? (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-xs py-16 flex items-center justify-center">
            <AsporeaLoader size="md" />
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-gray-100">
            <p className="text-base font-bold text-red-600">
              Unable to load KYC requests
            </p>
            <p className="text-xs text-gray-500 mt-1">{error}</p>
            <button
              type="button"
              onClick={refetch}
              className="mt-4 px-4 py-2 rounded-full bg-[#0D80F2] text-white text-xs font-semibold"
            >
              Retry
            </button>
          </div>
        ) : records.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center border border-gray-100">
            <p className="text-base font-bold text-gray-900">
              No matching KYC packets
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Try switching status tabs or clearing your search filter.
            </p>
          </div>
        ) : (
          records.map((r) => (
            <article
              key={r._id}
              className={`bg-white rounded-2xl p-4 border border-gray-100 shadow-xs hover:shadow-md hover:border-blue-100 transition-all grid grid-cols-1 md:grid-cols-2 ${KYC_GRID_LAYOUT} gap-3 items-center`}
            >
              {/* 1. Ref & Entity ID */}
              <div className="min-w-0">
                <p className="font-mono text-xs font-bold text-[#003B7B] truncate">
                  {r.id}
                </p>
                <p
                  className={`font-mono text-[11px] mt-0.5 truncate ${
                    r.status === "Approved"
                      ? "text-emerald-700 font-bold"
                      : "text-gray-500"
                  }`}
                >
                  {r.entityId}
                </p>
              </div>

              {/* 2. Company & Reg No */}
              <div className="min-w-0">
                <p
                  title={r.company}
                  className="text-sm font-semibold text-gray-900 truncate"
                >
                  {r.company}
                </p>
                <p className="font-mono text-xs text-gray-500 truncate">
                  Reg: {r.regNo}
                </p>
              </div>

              {/* 3. Classification */}
              <div className="flex items-center gap-2 flex-wrap min-w-0">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    r.type === "Employer"
                      ? "bg-blue-50 text-[#0D80F2]"
                      : r.type === "Agency"
                        ? "bg-purple-50 text-purple-700"
                        : "bg-cyan-50 text-cyan-700"
                  }`}
                >
                  {r.type}
                </span>
                <span className="text-xs font-medium text-gray-600">
                  {r.country}
                </span>
              </div>

              {/* 4. SPOC */}
              <div className="min-w-0">
                <p
                  title={r.spoc}
                  className="text-xs font-medium text-gray-900 truncate"
                >
                  {r.spoc}
                </p>
              </div>

              {/* 5. Verification Readiness */}
              <div className="min-w-0">
                <span className="inline-block max-w-full truncate px-2.5 py-1 rounded-lg bg-slate-50 text-gray-700 text-[11px] font-semibold border border-slate-100">
                  {r.readiness}
                </span>
              </div>

              {/* 6. Status */}
              <div className="flex items-center">
                {r.status === "Approved" ? (
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                    Approved
                  </span>
                ) : r.status === "Rejected" ? (
                  <span className="px-2.5 py-1 rounded-full bg-red-50 text-red-700 text-[11px] font-semibold">
                    Rejected
                  </span>
                ) : (
                  <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-[11px] font-semibold">
                    Pending
                  </span>
                )}
              </div>

              {/* 7. Action */}
              <div className="flex md:justify-end">
                <button
                  type="button"
                  onClick={() => openDrawer(r.id)}
                  className="px-3.5 py-2 rounded-full bg-blue-50 text-[#0D80F2] text-xs font-semibold whitespace-nowrap hover:bg-[#0D80F2] hover:text-white transition-colors"
                >
                  Review Packet
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      {/* Verification Drawer + Morph Document Preview Modal */}
      <KycVerificationDrawer
        isOpen={isDrawerOpen}
        loading={drawerLoading}
        record={activeRecord}
        actionLoading={actionLoading}
        onClose={closeDrawer}
        onApprove={approveRecord}
        onReject={rejectRecord}
      />
    </div>
  );
};

export default KycRequests;