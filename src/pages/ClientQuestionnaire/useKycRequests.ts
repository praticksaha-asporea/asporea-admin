import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  getKycRequestByIdApi,
  getKycRequestsApi,
  reviewKycRequestApi,
} from "../../service/apis/kyc.api";
import type {
  KycCountryFilter,
  KycStatusFilter,
  KycTypeFilter,
} from "../../types/payloads/kyc/kyc.payloads";
import type {
  KycRequestItem,
  KycRequestStats,
} from "../../types/responses/kyc/kyc.responses";

interface UseKycRequestsOptions {
  status: KycStatusFilter;
  type: KycTypeFilter;
  country: KycCountryFilter | string;
  search: string;
  page?: number;
  limit?: number;
}

export const useKycRequests = ({
  status,
  type,
  country,
  search,
  page = 1,
  limit = 100,
}: UseKycRequestsOptions) => {
  const [records, setRecords] = useState<KycRequestItem[]>([]);
  const [stats, setStats] = useState<KycRequestStats>({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState<string>(search);

  // Drawer & Review Action States
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [drawerLoading, setDrawerLoading] = useState<boolean>(false);
  const [activeRecord, setActiveRecord] = useState<KycRequestItem | null>(null);
  const [actionLoading, setActionLoading] = useState<boolean>(false);

  const listReqIdRef = useRef<number>(0);
  const drawerReqIdRef = useRef<number>(0);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 350);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchKycRequests = useCallback(async () => {
    const currentReqId = ++listReqIdRef.current;
    setLoading(true);
    setError(null);

    try {
      const res = await getKycRequestsApi({
        status,
        type,
        country,
        search: debouncedSearch.trim() || undefined,
        page,
        limit,
      });

      if (currentReqId !== listReqIdRef.current) return;

      if (res?.success && res.data) {
        setRecords(res.data.records || []);
        setStats(
          res.data.stats || { total: 0, pending: 0, approved: 0, rejected: 0 },
        );
      } else {
        setError(res?.message || "Failed to load KYC requests.");
      }
    } catch (err: any) {
      if (currentReqId !== listReqIdRef.current) return;
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load KYC requests.",
      );
    } finally {
      if (currentReqId === listReqIdRef.current) {
        setLoading(false);
      }
    }
  }, [status, type, country, debouncedSearch, page, limit]);

  useEffect(() => {
    fetchKycRequests();
  }, [fetchKycRequests]);

  // Open Drawer + Fetch Latest Packet Details By ID
  const openDrawer = useCallback(
    async (recordId: string) => {
      const reqId = ++drawerReqIdRef.current;
      setIsDrawerOpen(true);
      setDrawerLoading(true);

      const cached =
        records.find((r) => r.id === recordId || r._id === recordId) || null;
      setActiveRecord(cached);

      try {
        const res = await getKycRequestByIdApi(recordId);
        if (reqId !== drawerReqIdRef.current) return;

        if (res?.success && res.data) {
          setActiveRecord(res.data);
        }
      } catch (err: any) {
        if (reqId !== drawerReqIdRef.current) return;
        toast.error(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to fetch KYC packet details",
        );
        if (!cached) setIsDrawerOpen(false);
      } finally {
        if (reqId === drawerReqIdRef.current) {
          setDrawerLoading(false);
        }
      }
    },
    [records],
  );

  const closeDrawer = useCallback(() => {
    drawerReqIdRef.current++;
    setIsDrawerOpen(false);
    setDrawerLoading(false);
    setActiveRecord(null);
  }, []);

  // Approve & Issue Future-Proof Entity ID
  const approveRecord = useCallback(
    async (recordId: string) => {
      if (actionLoading) return;
      setActionLoading(true);
      try {
        const res = await reviewKycRequestApi(recordId, { action: "APPROVE" });
        if (res?.success && res.data) {
          const updated = res.data;
          setActiveRecord(updated);
          toast.success(
            res.message || `Approved! Issued Entity ID ${updated.entityId}`,
          );
          await fetchKycRequests();
        } else {
          toast.error(res?.message || "Failed to approve KYC request");
        }
      } catch (err: any) {
        toast.error(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to approve KYC request",
        );
      } finally {
        setActionLoading(false);
      }
    },
    [actionLoading, fetchKycRequests],
  );

  // Reject with Compliance Reason
  const rejectRecord = useCallback(
    async (recordId: string, reason: string) => {
      if (actionLoading) return;
      if (!reason.trim()) {
        toast.error("Please enter a compliance rejection reason");
        return;
      }

      setActionLoading(true);
      try {
        const res = await reviewKycRequestApi(recordId, {
          action: "REJECT",
          rejectionReason: reason.trim(),
        });
        if (res?.success && res.data) {
          const updated = res.data;
          setActiveRecord(updated);
          toast.success(res.message || `Marked ${updated.id} as Rejected`);
          await fetchKycRequests();
        } else {
          toast.error(res?.message || "Failed to reject KYC request");
        }
      } catch (err: any) {
        toast.error(
          err?.response?.data?.message ||
            err?.message ||
            "Failed to reject KYC request",
        );
      } finally {
        setActionLoading(false);
      }
    },
    [actionLoading, fetchKycRequests],
  );

  return {
    records,
    stats,
    loading,
    error,
    refetch: fetchKycRequests,
    isDrawerOpen,
    drawerLoading,
    activeRecord,
    actionLoading,
    openDrawer,
    closeDrawer,
    approveRecord,
    rejectRecord,
  };
};