import { Pencil, Trash2 } from "lucide-react";
import CustomTable, {
  UserCell,
  RoleBadge,
  StatusBadge,
  type ColumnDef,
  type RowAction,
} from "../../components/UI/customTable/CustomTable";
import type { UserResponseData } from "../../types/responses/user/user.responses";
import { useUserList } from "./useUserList";

const UserList = () => {
  const {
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
  } = useUserList();

  const columns: ColumnDef<UserResponseData>[] = [
    {
      header: "User Details",
      accessor: (row) => (
        <UserCell
          firstName={row.firstName}
          lastName={row.lastName}
          email={row.email}
          profilePic={row.profilePic}
        />
      ),
    },
    {
      header: "Role",
      accessor: (row) => <RoleBadge role={row.role} />,
    },
    {
      header: "Status",
      accessor: (row) => {
        const isActive = row.status === "active";
        const isUpdating = statusUpdatingId === row._id;
        const isToggleAllowed =
          row.role !== "admin" &&
          (row.status === "active" || row.status === "inactive");

        return (
          <div className="flex items-center gap-2.5">
            {isToggleAllowed && (
              <button
                type="button"
                role="switch"
                aria-checked={isActive}
                title={
                  isActive ? "Click to mark Inactive" : "Click to mark Active"
                }
                disabled={isUpdating}
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleStatus(row);
                }}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus:outline-none disabled:opacity-50 ${
                  isActive ? "bg-emerald-500" : "bg-gray-300"
                }`}
              >
                <span
                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform duration-200 ${
                    isActive ? "translate-x-4.5" : "translate-x-1"
                  }`}
                />
              </button>
            )}
            <StatusBadge status={row.status} />
          </div>
        );
      },
    },
    {
      header: "Joined Date",
      accessor: (row) => (
        <span className="text-sm text-gray-500 font-medium">
          {new Date(row.createdAt).toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </span>
      ),
    },
  ];

  const rowActions: RowAction<UserResponseData>[] = [
    {
      icon: <Pencil className="w-4 h-4" />,
      label: "Edit",
      onClick: handleEdit,
      colorClass: "hover:text-[#0054a6] hover:bg-blue-50",
    },
    {
      icon: <Trash2 className="w-4 h-4" />,
     label: "Delete (Inactive users only)",
      onClick: handleDelete,
      colorClass: "hover:text-red-500 hover:bg-red-50",
    },
  ];

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <p className="text-red-500 font-bold text-sm">{error}</p>
        <button
          onClick={fetchUsers}
          className="px-5 py-2.5 bg-[#0D80F2] text-white text-sm font-bold rounded-xl hover:scale-[1.02] transition-all"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <CustomTable<UserResponseData>
      title="User Management"
      subtitle="Manage your team members and their account permissions."
      addLabel="Add New User"
      onAdd={() => navigate("/users/add")}
      columns={columns}
      data={users}
      totalCount={totalCount}
      currentPage={page}
      pageSize={PAGE_SIZE}
      onPageChange={setPage}
      searchValue={search}
      onSearchChange={handleSearch}
      filterValues={filters}
      onFilterChange={handleFilterChange}
      filters={filterConfigs}
      rowActions={rowActions}
      loading={loading}
      emptyMessage="No users found matching your search / filter."
    />
  );
};

export default UserList;