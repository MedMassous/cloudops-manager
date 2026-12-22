"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Lock,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import { getStoredUser, getUserInitials, type UserRole } from "@/lib/auth";
import {
  BTN_PRIMARY,
  BTN_SECONDARY,
  CARD_CLASS,
  EmptyState,
  ErrorBanner,
  INPUT_CLASS,
  LoadingState,
  Modal,
  PageContainer,
  PageHeader,
  RoleBadge,
  SELECT_CLASS,
  StatCard,
  StatusBadge,
} from "@/components/ui";

type UserRecord = {
  id: string;
  fullName: string;
  email: string;
  isActive: boolean;
  createdAt: string;
  role: {
    name: UserRole;
  };
};

type UsersResponse = {
  data: UserRecord[];
  meta: {
    total: number;
    page: number;
    limit: number;
  };
};

type UserForm = {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
};

const emptyForm: UserForm = {
  fullName: "",
  email: "",
  password: "",
  role: "VIEWER",
};

export default function UsersPage() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");

  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [currentUserId, setCurrentUserId] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [form, setForm] = useState<UserForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await apiRequest<UsersResponse>("/api/users?limit=100");
      setUsers(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const stored = getStoredUser();
    if (stored) {
      setCurrentUserId(stored.id);
      const admin = stored.role === "ADMIN";
      setIsAdmin(admin);
      if (admin) {
        void fetchUsers();
      } else {
        setLoading(false);
      }
    } else {
      setIsAdmin(false);
      setLoading(false);
    }
  }, [fetchUsers]);

  const filteredUsers = useMemo(() => {
    const query = search.toLowerCase().trim();
    return users.filter((user) => {
      const matchesSearch =
        !query ||
        user.fullName.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query);
      const matchesRole =
        roleFilter === "ALL" || user.role.name === roleFilter;
      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const activeUsers = users.filter((u) => u.isActive).length;
  const inactiveUsers = users.length - activeUsers;
  const adminUsers = users.filter((u) => u.role.name === "ADMIN").length;

  function openCreateModal() {
    setEditingUser(null);
    setForm(emptyForm);
    setActionError("");
    setModalOpen(true);
  }

  function openEditModal(user: UserRecord) {
    setEditingUser(user);
    setForm({
      fullName: user.fullName,
      email: user.email,
      password: "",
      role: user.role.name,
    });
    setActionError("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;
    setModalOpen(false);
    setEditingUser(null);
    setForm(emptyForm);
    setActionError("");
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setActionError("");

    try {
      const payload: Record<string, string> = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        role: form.role,
      };

      if (!editingUser || form.password.trim()) {
        payload.password = form.password;
      }

      if (editingUser) {
        await apiRequest(`/api/users/${editingUser.id}`, {
          method: "PATCH",
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest("/api/users", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }

      setModalOpen(false);
      setEditingUser(null);
      setForm(emptyForm);
      await fetchUsers();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleUserStatus(user: UserRecord) {
    const action = user.isActive ? "deactivate" : "activate";
    if (!window.confirm(`Are you sure you want to ${action} ${user.fullName}?`)) {
      return;
    }

    try {
      setError("");
      await apiRequest(`/api/users/${user.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      await fetchUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update user.");
    }
  }

  async function deleteUser(user: UserRecord) {
    if (
      !window.confirm(
        `Are you sure you want to permanently delete ${user.fullName}?`
      )
    ) {
      return;
    }

    try {
      setError("");
      await apiRequest(`/api/users/${user.id}`, { method: "DELETE" });
      await fetchUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete user.");
    }
  }

  if (isAdmin === null) {
    return (
      <PageContainer>
        <LoadingState message="Checking permissions..." />
      </PageContainer>
    );
  }

  if (!isAdmin) {
    return (
      <PageContainer>
        <div className={`border-rose-200 p-12 text-center ${CARD_CLASS}`}>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <Lock size={24} />
          </div>
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Access Denied
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Only administrators can manage platform users.
          </p>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer>
      <PageHeader
        icon={Users}
        title="Users"
        description="Manage platform accounts, roles, and access status."
        iconClass="bg-indigo-50 text-indigo-600 ring-1 ring-inset ring-indigo-600/10"
        actions={
          <>
            <button
              type="button"
              onClick={() => void fetchUsers()}
              disabled={loading}
              className={BTN_SECONDARY}
            >
              <RefreshCw size={15} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className={BTN_PRIMARY}
            >
              <Plus size={16} />
              Add user
            </button>
          </>
        }
      />

      <ErrorBanner message={error} onDismiss={() => setError("")} />

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total users"
          value={loading ? "—" : users.length}
          detail="Registered accounts"
          icon={Users}
          iconClass="bg-blue-50 text-blue-600"
        />
        <StatCard
          label="Active users"
          value={loading ? "—" : activeUsers}
          detail="Can sign in"
          icon={UserCheck}
          iconClass="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          label="Inactive users"
          value={loading ? "—" : inactiveUsers}
          detail="Access disabled"
          icon={UserX}
          iconClass="bg-rose-50 text-rose-600"
        />
        <StatCard
          label="Administrators"
          value={loading ? "—" : adminUsers}
          detail="Full system access"
          icon={ShieldCheck}
          iconClass="bg-indigo-50 text-indigo-600"
        />
      </section>

      <section className={`overflow-hidden ${CARD_CLASS}`}>
        <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Platform users
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 tabular-nums">
              {filteredUsers.length}{" "}
              {filteredUsers.length === 1 ? "user" : "users"} found
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative sm:w-64">
              <Search
                size={16}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search users..."
                className={`${INPUT_CLASS} bg-slate-50 pl-10 focus:bg-white`}
              />
            </div>

            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
              aria-label="Filter by role"
              className={`${SELECT_CLASS} sm:w-36`}
            >
              <option value="ALL">All roles</option>
              <option value="ADMIN">Admin</option>
              <option value="DEVOPS">DevOps</option>
              <option value="VIEWER">Viewer</option>
            </select>
          </div>
        </div>

        {loading ? (
          <LoadingState message="Loading users..." />
        ) : filteredUsers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No users found"
            description="Try changing your search or role filter."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Created</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((user) => {
                  const isCurrentUser = user.id === currentUserId;
                  return (
                    <tr
                      key={user.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-xs font-bold text-white">
                            {getUserInitials(user.fullName)}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">
                              {user.fullName}
                              {isCurrentUser && (
                                <span className="ml-2 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-600 ring-1 ring-inset ring-blue-600/15">
                                  You
                                </span>
                              )}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1.5 font-mono text-xs text-slate-500">
                              <Mail size={12} className="text-slate-400" />
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <RoleBadge role={user.role.name} />
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge
                          status={user.isActive ? "ACTIVE_USER" : "INACTIVE"}
                        />
                      </td>
                      <td className="px-5 py-4 font-mono text-xs text-slate-500 tabular-nums">
                        {new Date(user.createdAt).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(user)}
                            title="Edit user"
                            aria-label={`Edit ${user.fullName}`}
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-600"
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            type="button"
                            onClick={() => void toggleUserStatus(user)}
                            disabled={isCurrentUser}
                            title={
                              isCurrentUser
                                ? "You cannot deactivate your own account"
                                : user.isActive
                                  ? "Deactivate user"
                                  : "Activate user"
                            }
                            aria-label={
                              user.isActive
                                ? `Deactivate ${user.fullName}`
                                : `Activate ${user.fullName}`
                            }
                            className="rounded-lg border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            {user.isActive ? (
                              <UserX size={15} />
                            ) : (
                              <UserCheck size={15} />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => void deleteUser(user)}
                            disabled={isCurrentUser}
                            title={
                              isCurrentUser
                                ? "You cannot delete your own account"
                                : "Delete user"
                            }
                            aria-label={`Delete ${user.fullName}`}
                            className="rounded-lg border border-slate-200 p-2 text-rose-600 transition hover:border-rose-200 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen && (
        <Modal
          title={editingUser ? "Edit user" : "Create user"}
          subtitle={
            editingUser
              ? "Update account information and role permissions."
              : "Add a new user to CloudOps Manager."
          }
          icon={Users}
          onClose={closeModal}
          disabled={saving}
        >
          <form onSubmit={handleSubmit}>
            <div className="space-y-4 p-6">
              {actionError && (
                <ErrorBanner
                  message={actionError}
                  onDismiss={() => setActionError("")}
                />
              )}

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Full name <span className="text-rose-500">*</span>
                </label>
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={form.fullName}
                  onChange={(event) =>
                    setForm({ ...form, fullName: event.target.value })
                  }
                  placeholder="Jane Doe"
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Email address <span className="text-rose-500">*</span>
                </label>
                <input
                  required
                  type="email"
                  maxLength={255}
                  value={form.email}
                  onChange={(event) =>
                    setForm({ ...form, email: event.target.value })
                  }
                  placeholder="jane@cloudops.local"
                  className={`${INPUT_CLASS} font-mono`}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Password {editingUser && "(optional)"}
                </label>
                <input
                  required={!editingUser}
                  minLength={8}
                  maxLength={72}
                  type="password"
                  value={form.password}
                  onChange={(event) =>
                    setForm({ ...form, password: event.target.value })
                  }
                  placeholder={
                    editingUser
                      ? "Leave blank to keep current password"
                      : "At least 8 characters"
                  }
                  className={INPUT_CLASS}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-slate-700">
                  Role
                </label>
                <select
                  value={form.role}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      role: event.target.value as UserRole,
                    })
                  }
                  className={SELECT_CLASS}
                >
                  <option value="ADMIN">Admin</option>
                  <option value="DEVOPS">DevOps</option>
                  <option value="VIEWER">Viewer</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className={BTN_PRIMARY}>
                {saving ? (
                  <RefreshCw size={15} className="animate-spin" />
                ) : (
                  <Save size={15} />
                )}
                {saving
                  ? "Saving..."
                  : editingUser
                    ? "Save changes"
                    : "Create user"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </PageContainer>
  );
}
