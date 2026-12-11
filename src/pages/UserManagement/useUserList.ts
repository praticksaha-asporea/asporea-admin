import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

import {
  type FilterConfig,
} from "../../components/UI/customTable/CustomTable";
import {
  getUsersApi,
  updateUserApi,
  deleteUserApi,
} from "../../service/apis/user.api";
import { confirmToast } from "../../utils/confirmToast";
import useDebounce from "../../utils/useDebounce";
import type { UserResponseData } from "../../types/responses/user/user.responses";

const filterConfigs: FilterConfig[] = [
  {
    key: "role",
    placeholder: "All Roles",
    options: [
      { label: "User", value: "user" },
      { label: "TAC", value: "tac" },
      { label: "TAC Head", value: "tac_head" },
      { label: "Foe", value: "foe" },
      { label: "Finance", value: "finance" },
      { label: "Coordinator", value: "coordinator" },
      { label: "Branch Head", value: "branch_head" },
      { label: "Business Development Manager", value: "bdm" },  
    ],
  },
  {
    key: "status",
    placeholder: "All Status",
    options: [
      { label: "Active", value: "active" },
      { label: "Inactive", value: "inactive" },
      { label: "Deleted", value: "deleted" },
    ],
  },
];

const PAGE_SIZE = 10;

export const useUserList = () => {
  const navigate = useNavigate();

  const [users, setUsers] = useState<UserResponseData[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [statusUpdatingId, setStatusUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search, 400);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value === "all" ? "" : value }));
    setPage(1);
  };

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {
        page: String(page),
        limit: String(PAGE_SIZE),
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v)),
      };
      const res = await getUsersApi(params);
      setUsers(res?.data?.data ?? []);
      setTotalCount(res?.data?.pagination?.total ?? 0);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, filters]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleEdit = (user: UserResponseData) =>
    navigate(`/users/edit/${user._id}`);

  // ── Active / Inactive Status Toggle ────────────────────────────────────────
  const handleToggleStatus = async (user: UserResponseData) => {
    if (user.role === "admin") {
      toast.error("Admin status cannot be changed here.");
      return;
    }

    const nextStatus = user.status === "active" ? "inactive" : "active";
    setStatusUpdatingId(user._id);

    try {
      const res = await updateUserApi(user._id, { status: nextStatus });
      if (res?.success !== false) {
        setUsers((prev) =>
          prev.map((u) =>
            u._id === user._id ? { ...u, status: nextStatus } : u,
          ),
        );
        toast.success(
          `User marked as ${nextStatus === "active" ? "Active" : "Inactive"}.`,
        );
      } else {
        toast.error(res?.message ?? "Failed to update status.");
      }
    } catch (err: any) {
      toast.error(
        err?.response?.data?.message ?? "Failed to update user status.",
      );
    } finally {
      setStatusUpdatingId(null);
    }
  };

  // ── Role-Based Delete with Active Status Guard ─────────────────────────────
 const handleDelete = async (user: UserResponseData) => {
    if (user.role === "admin") {
      toast.error("Admin accounts cannot be deleted.");
      return;
    }

    // 1. Staff & Partner Roles (TAC, TAC Head, FOE, Coordinator, etc.) -> Never Hard Delete
    if (user.role !== "user") {
      const roleLabel = user.role.replace("_", " ").toUpperCase();

      if (user.status === "active") {
        const confirmed = await confirmToast(
          `Warning: Deleting a ${roleLabel} account can cause issues in assigned schedules and system workflows. Instead of deleting, do you want to mark this user as Inactive?`,
        );
        if (!confirmed) return;

        setStatusUpdatingId(user._id);
        try {
          const res = await updateUserApi(user._id, { status: "inactive" });
          if (res?.success !== false) {
            setUsers((prev) =>
              prev.map((u) =>
                u._id === user._id ? { ...u, status: "inactive" } : u,
              ),
            );
            toast.success(
              `${roleLabel} user marked as Inactive instead of deleting.`,
            );
          } else {
            toast.error(res?.message ?? "Failed to update status.");
          }
        } catch (err: any) {
          toast.error(
            err?.response?.data?.message ?? "Failed to deactivate user.",
          );
        } finally {
          setStatusUpdatingId(null);
        }
      } else {
        // Already inactive -> No confirm button, just error/info toast
        toast.error(
          `${roleLabel} accounts cannot be permanently deleted to protect system records. This user is already Inactive.`,
        );
      }
      return;
    }

    // 2. Candidate Role (role === "user") -> Must be Inactive first, then A-to-Z Clean
    if (user.status !== "inactive") {
      toast.error(
        "Active candidate cannot be deleted. Please deactivate the user first.",
      );
      return;
    }

    const confirmed = await confirmToast(
      "Deleting this candidate will permanently clean their entire data (inquiries, schedules, assessments, documents, uploads, and logs) from the system. Are you sure you want to continue with this operation?",
    );
    if (!confirmed) return;

    try {
      const res = await deleteUserApi(user._id);
      if (res?.success !== false) {
        setUsers((prev) => prev.filter((u) => u._id !== user._id));
        setTotalCount((c) => Math.max(0, c - 1));
        toast.success(res?.message ?? "Candidate data cleaned permanently.");
      } else {
        toast.error(res?.message ?? "Failed to delete user.");
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message ?? "Failed to delete user.");
    }
  };

  return {
    error,
    fetchUsers,
    users,
    totalCount,
    page,
    PAGE_SIZE,
    setPage,
    search,
    handleSearch,
    filters,
    handleFilterChange,
    filterConfigs,
    handleEdit,
    handleToggleStatus,
    statusUpdatingId,
    handleDelete,
    loading,
    navigate,
  };
};