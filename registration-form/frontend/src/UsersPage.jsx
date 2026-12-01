import { useEffect, useMemo, useState } from "react";
import { validateAll } from "./validators.js";

const SORT_OPTIONS = [
  { value: "id", label: "Registration order" },
  { value: "name", label: "Name" },
  { value: "email", label: "Email" },
  { value: "phone", label: "Phone No" },
];

const editFields = [
  { name: "name", label: "Name", type: "text" },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone No", type: "tel", maxLength: 10 },
];

// "abc@gmail.com" -> "gmail.com"
const getDomain = (email) => email.split("@")[1] || "";

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState({ type: "", message: "" });

  // search / filter / sort
  const [search, setSearch] = useState("");
  const [domainFilter, setDomainFilter] = useState("all");
  const [sortBy, setSortBy] = useState("id");
  const [sortDir, setSortDir] = useState("asc");

  // edit modal
  const [editingUser, setEditingUser] = useState(null);
  const [editValues, setEditValues] = useState({ name: "", email: "", phone: "" });
  const [editErrors, setEditErrors] = useState({});
  const [saving, setSaving] = useState(false);

  // delete modal
  const [deletingUser, setDeletingUser] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch("/api/users");
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Could not load users.");
      setUsers(data.users);
    } catch (err) {
      setLoadError(
        err instanceof TypeError ? "Cannot reach the server. Is the backend running?" : err.message
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  // hide the success / error message after a few seconds
  useEffect(() => {
    if (!notice.message) return;
    const t = setTimeout(() => setNotice({ type: "", message: "" }), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  // list of email domains for the filter dropdown
  const domains = useMemo(() => {
    const set = new Set(users.map((u) => getDomain(u.email)).filter(Boolean));
    return [...set].sort();
  }, [users]);

  // if the selected domain no longer exists (user deleted / edited) go back to "all"
  useEffect(() => {
    if (domainFilter !== "all" && !domains.includes(domainFilter)) setDomainFilter("all");
  }, [domains, domainFilter]);

  // apply search + filter + sort
  const visibleUsers = useMemo(() => {
    const term = search.trim().toLowerCase();

    let list = users.filter((u) => {
      const matchesSearch =
        !term ||
        u.name.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term) ||
        u.phone.includes(term);
      const matchesDomain = domainFilter === "all" || getDomain(u.email) === domainFilter;
      return matchesSearch && matchesDomain;
    });

    list = [...list].sort((a, b) => {
      let result;
      if (sortBy === "id") result = a.id - b.id;
      else result = String(a[sortBy]).localeCompare(String(b[sortBy]), undefined, { sensitivity: "base" });
      return sortDir === "asc" ? result : -result;
    });

    return list;
  }, [users, search, domainFilter, sortBy, sortDir]);

  const clearFilters = () => {
    setSearch("");
    setDomainFilter("all");
    setSortBy("id");
    setSortDir("asc");
  };

  const filtersActive = search || domainFilter !== "all" || sortBy !== "id" || sortDir !== "asc";

  // ---------- edit ----------
  const openEdit = (user) => {
    setEditingUser(user);
    setEditValues({ name: user.name, email: user.email, phone: user.phone });
    setEditErrors({});
  };

  const closeEdit = () => {
    if (saving) return;
    setEditingUser(null);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    const next = { ...editValues, [name]: value };
    setEditValues(next);
    // re-validate only the field that changed
    const fieldError = validateAll({ [name]: value })[name] || "";
    setEditErrors((prev) => ({ ...prev, [name]: fieldError }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateAll(editValues);
    setEditErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/users/${editingUser.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editValues),
      });
      const data = await res.json();

      if (res.ok) {
        setUsers((prev) =>
          prev.map((u) => (u.id === editingUser.id ? { ...u, ...data.user } : u))
        );
        setEditingUser(null);
        setNotice({ type: "success", message: data.message });
      } else if (data.errors) {
        setEditErrors(data.errors); // backend validation / duplicate email
      } else {
        setEditErrors({ form: data.message || "Could not update user." });
        if (res.status === 404) loadUsers();
      }
    } catch {
      setEditErrors({ form: "Cannot reach the server. Is the backend running?" });
    } finally {
      setSaving(false);
    }
  };

  // ---------- delete ----------
  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/users/${deletingUser.id}`, { method: "DELETE" });
      const data = await res.json();

      if (res.ok) {
        setUsers((prev) => prev.filter((u) => u.id !== deletingUser.id));
        setNotice({ type: "success", message: data.message });
      } else {
        setNotice({ type: "error", message: data.message || "Could not delete user." });
        if (res.status === 404) loadUsers(); // already deleted somewhere else, refresh
      }
    } catch {
      setNotice({ type: "error", message: "Cannot reach the server. Is the backend running?" });
    } finally {
      setDeleting(false);
      setDeletingUser(null);
    }
  };

  return (
    <div className="users-page">
      <div className="users-card">
        <div className="users-header">
          <h2>Registered Users</h2>
          <span className="count">
            {visibleUsers.length} of {users.length} users
          </span>
        </div>

        {notice.message && <div className={`alert ${notice.type}`}>{notice.message}</div>}

        <div className="toolbar">
          <input
            type="search"
            className="search-input"
            placeholder="Search by name, email or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="toolbar-group">
            <label htmlFor="domainFilter">Filter</label>
            <select id="domainFilter" value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)}>
              <option value="all">All email domains</option>
              {domains.map((d) => (
                <option key={d} value={d}>
                  @{d}
                </option>
              ))}
            </select>
          </div>

          <div className="toolbar-group">
            <label htmlFor="sortBy">Sort by</label>
            <select id="sortBy" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Sort direction"
              value={sortDir}
              onChange={(e) => setSortDir(e.target.value)}
            >
              <option value="asc">Ascending</option>
              <option value="desc">Descending</option>
            </select>
          </div>

          {filtersActive && (
            <button type="button" className="btn btn-light" onClick={clearFilters}>
              Clear
            </button>
          )}
        </div>

        <div className="table-wrap">
          <table className="users-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone No</th>
                <th className="actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr>
                  <td colSpan="4" className="empty">Loading users...</td>
                </tr>
              )}

              {!loading && loadError && (
                <tr>
                  <td colSpan="4" className="empty error-text">
                    {loadError}{" "}
                    <button type="button" className="link-btn" onClick={loadUsers}>Try again</button>
                  </td>
                </tr>
              )}

              {!loading && !loadError && users.length === 0 && (
                <tr>
                  <td colSpan="4" className="empty">No users registered yet.</td>
                </tr>
              )}

              {!loading && !loadError && users.length > 0 && visibleUsers.length === 0 && (
                <tr>
                  <td colSpan="4" className="empty">No users match your search / filter.</td>
                </tr>
              )}

              {!loading &&
                !loadError &&
                visibleUsers.map((u) => (
                  <tr key={u.id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td>{u.phone}</td>
                    <td className="actions-col">
                      <button type="button" className="btn btn-edit" onClick={() => openEdit(u)}>
                        Edit
                      </button>
                      <button type="button" className="btn btn-delete" onClick={() => setDeletingUser(u)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ---------- Edit modal ---------- */}
      {editingUser && (
        <div className="modal-overlay" onClick={closeEdit}>
          <form
            className="modal"
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleEditSubmit}
            noValidate
          >
            <h3>Edit User</h3>

            {editErrors.form && <div className="alert error">{editErrors.form}</div>}

            {editFields.map((f) => (
              <div className="field" key={f.name}>
                <label htmlFor={`edit-${f.name}`}>{f.label}</label>
                <input
                  id={`edit-${f.name}`}
                  name={f.name}
                  type={f.type}
                  maxLength={f.maxLength}
                  value={editValues[f.name]}
                  onChange={handleEditChange}
                  className={editErrors[f.name] ? "invalid" : ""}
                />
                {editErrors[f.name] && <span className="error">{editErrors[f.name]}</span>}
              </div>
            ))}

            <div className="modal-actions">
              <button type="button" className="btn btn-light" onClick={closeEdit} disabled={saving}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ---------- Delete confirmation modal ---------- */}
      {deletingUser && (
        <div className="modal-overlay" onClick={() => !deleting && setDeletingUser(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Delete User</h3>
            <p className="confirm-text">
              Are you sure you want to delete <strong>{deletingUser.name}</strong> ({deletingUser.email})?
              This cannot be undone.
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn btn-light"
                onClick={() => setDeletingUser(null)}
                disabled={deleting}
              >
                Cancel
              </button>
              <button type="button" className="btn btn-delete-solid" onClick={handleDelete} disabled={deleting}>
                {deleting ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
