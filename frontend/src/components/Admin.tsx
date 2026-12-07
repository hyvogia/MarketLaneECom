import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import API from "../axios";
import unplugged from "../assets/unplugged.png";
import type { AnalyticsSummary, ProductItem, UserSummary } from "../types/models";

function extractErrorMessage(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: unknown } };
  const data = axiosErr?.response?.data;
  if (typeof data === "string" && data) {
    return data;
  }
  return fallback;
}

function Admin() {
  const navigate = useNavigate();
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [newUser, setNewUser] = useState({ username: "", password: "", role: "ROLE_USER" });
  const [error, setError] = useState("");

  async function fetchData() {
    try {
      const [usersRes, productsRes, analyticsRes] = await Promise.all([
        API.get<UserSummary[]>("/admin/users"),
        API.get<ProductItem[]>("/admin/products"),
        API.get<AnalyticsSummary>("/admin/analytics"),
      ]);

      setUsers(usersRes.data || []);
      const backendProducts = productsRes.data || [];

      const productsWithImages = await Promise.all(
        backendProducts.map(async function (p) {
          try {
            const resp = await API.get<Blob>(`/product/${p.id}/image`, { responseType: "blob" });
            const imageUrl = URL.createObjectURL(resp.data);
            return { ...p, imageUrl };
          } catch {
            return { ...p, imageUrl: unplugged };
          }
        })
      );

      setProducts(productsWithImages);
      setAnalytics(analyticsRes.data || null);
      setError("");
    } catch (err: unknown) {
      setError(extractErrorMessage(err, "Failed to load admin data"));
    }
  }

  useEffect(
    function () {
      if (localStorage.getItem("role") !== "ROLE_ADMIN") {
        navigate("/");
        return;
      }
      void fetchData();
    },
    [navigate]
  );

  useEffect(
    function () {
      return function () {
        products.forEach(function (p) {
          if (p?.imageUrl?.startsWith("blob:")) URL.revokeObjectURL(p.imageUrl);
        });
      };
    },
    [products]
  );

  async function createUser(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    try {
      await API.post("/admin/users", newUser);
      setNewUser({ username: "", password: "", role: "ROLE_USER" });
      await fetchData();
    } catch (err: unknown) {
      setError(extractErrorMessage(err, "Failed to create user"));
    }
  }

  async function toggleUserStatus(user: UserSummary) {
    try {
      await API.patch(`/admin/users/${user.id}/status`, { active: !user.active });
      await fetchData();
    } catch (err: unknown) {
      setError(extractErrorMessage(err, "Failed to update user status"));
    }
  }

  async function updateUserRole(user: UserSummary, role: string) {
    try {
      await API.patch(`/admin/users/${user.id}/role`, { role });
      await fetchData();
    } catch (err: unknown) {
      setError(extractErrorMessage(err, "Failed to update user role"));
    }
  }

  async function deleteUser(id: number) {
    const user = users.find(function (u) {
      return u.id === id;
    });
    const username = user?.username;
    if (!window.confirm(`Delete user ${username || id}? This cannot be undone.`)) return;

    try {
      await API.delete(`/admin/users/${id}`);
      await fetchData();

      if (username && username === localStorage.getItem("username")) {
        localStorage.removeItem("token");
        localStorage.removeItem("username");
        localStorage.removeItem("role");
        window.dispatchEvent(new Event("authChanged"));
        navigate("/login");
      }
    } catch (err: unknown) {
      setError(extractErrorMessage(err, "Failed to delete user"));
    }
  }

  async function deleteProduct(id: number) {
    if (!window.confirm("Delete this product? This cannot be undone.")) return;

    try {
      await API.delete(`/admin/products/${id}`);
      await fetchData();
    } catch (err: unknown) {
      setError(extractErrorMessage(err, "Failed to delete product"));
    }
  }

  let errorAlert = null;
  if (error) {
    errorAlert = <div className="alert alert-danger">{error}</div>;
  }

  let analyticsContent;
  if (analytics) {
    analyticsContent = (
      <div className="d-flex gap-3">
        <div>Products: <strong>{analytics.productCount}</strong></div>
        <div>Total stock: <strong>{analytics.totalStock}</strong></div>
        <div>Avg price: <strong>${analytics.avgPrice.toFixed(2)}</strong></div>
      </div>
    );
  } else {
    analyticsContent = <div>Loading...</div>;
  }

  let usersContent;
  if (users.length === 0) {
    usersContent = <div className="text-muted">No users</div>;
  } else {
    usersContent = (
      <div className="d-flex flex-column gap-2">
        {users.map(function (u) {
          let toggleBtnClass = "btn btn-sm border-0 p-1 text-success";
          let toggleIconClass = "fa-solid fa-toggle-on fs-4";
          let toggleTitle = "Active — click to deactivate";
          let toggleAriaLabel = "Deactivate user";
          if (!u.active) {
            toggleBtnClass = "btn btn-sm border-0 p-1 text-secondary";
            toggleIconClass = "fa-solid fa-toggle-off fs-4";
            toggleTitle = "Inactive — click to activate";
            toggleAriaLabel = "Activate user";
          }

          return (
            <div key={u.id} className="border rounded p-2 d-flex align-items-center gap-2">
              <div style={{ width: 38, height: 38, borderRadius: 8, background: "#f1f3f5", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{u.username?.charAt(0).toUpperCase()}</div>
              <div className="flex-grow-1">
                <div style={{ fontWeight: 700 }}>{u.username}</div>
                <select className="form-select form-select-sm mt-1" style={{ width: 130 }} value={u.role} onChange={function (e) { void updateUserRole(u, e.target.value); }}>
                  <option value="ROLE_USER">User</option>
                  <option value="ROLE_SELLER">Seller</option>
                  <option value="ROLE_ADMIN">Admin</option>
                </select>
              </div>
              <div className="d-flex align-items-center gap-2">
                <button className={toggleBtnClass} onClick={function () { void toggleUserStatus(u); }} title={toggleTitle} aria-label={toggleAriaLabel}><i className={toggleIconClass}></i></button>
                <button className="btn btn-sm btn-outline-danger" onClick={function () { void deleteUser(u.id); }} title="Delete user" aria-label="Delete user"><i className="fa-solid fa-trash"></i></button>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  let productsContent;
  if (products.length === 0) {
    productsContent = <div className="text-muted">No products</div>;
  } else {
    productsContent = (
      <div className="d-flex flex-column gap-2">
        {products.map(function (p) {
          let categoryLabel = "General";
          if (p.category) {
            categoryLabel = p.category;
          }

          return (
            <div key={p.id} className="border rounded p-2 d-flex align-items-center gap-2">
              <img src={p.imageUrl || unplugged} alt={p.name} style={{ width: 48, height: 48, objectFit: "cover", borderRadius: 6 }} />
              <div className="flex-grow-1">
                <div style={{ fontWeight: 700 }}>{p.name}</div>
                <div className="text-muted" style={{ fontSize: ".85rem" }}>{categoryLabel}</div>
              </div>
              <div style={{ textAlign: "right", marginRight: 8 }}>${Number(p.price).toFixed(2)}</div>
              <div><button className="btn btn-sm btn-danger" onClick={function () { void deleteProduct(p.id); }}>Delete</button></div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="container" style={{ marginTop: 80 }}>
      <div className="row g-4">
        <div className="col-md-4">
          <div className="card p-3">
            <h5>New User</h5>
            {errorAlert}
            <form onSubmit={function (e) { void createUser(e); }}>
              <div className="mb-2"><input className="form-control" placeholder="username" value={newUser.username} onChange={function (e) { setNewUser({ ...newUser, username: e.target.value }); }} /></div>
              <div className="mb-2"><input type="password" className="form-control" placeholder="password" value={newUser.password} onChange={function (e) { setNewUser({ ...newUser, password: e.target.value }); }} /></div>
              <div className="mb-2">
                <select className="form-select" value={newUser.role} onChange={function (e) { setNewUser({ ...newUser, role: e.target.value }); }}>
                  <option value="ROLE_USER">User</option>
                  <option value="ROLE_SELLER">Seller</option>
                  <option value="ROLE_ADMIN">Admin</option>
                </select>
              </div>
              <button className="btn btn-primary">Create</button>
            </form>
          </div>
        </div>

        <div className="col-md-8">
          <div className="card p-3 mb-3">
            <h5>Analytics</h5>
            {analyticsContent}
          </div>

          <div className="row g-3">
            <div className="col-md-6">
              <div className="card p-3 h-100">
                <h5>Users</h5>
                <div style={{ maxHeight: 420, overflowY: "auto" }}>{usersContent}</div>
              </div>
            </div>

            <div className="col-md-6">
              <div className="card p-3 h-100">
                <h5>Products</h5>
                <div style={{ maxHeight: 420, overflowY: "auto" }}>{productsContent}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Admin;
