import { useCallback, useContext, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../axios";
import AppContext from "../Context/Context";
import unplugged from "../assets/unplugged.png";
import type { ProductItem, SellerOrderItem } from "../types/models";

const ORDER_STATUSES = ["PENDING", "PROCESSING", "FULFILLED", "CANCELLED"];

function extractError(err: unknown, fallback: string): string {
  const axiosErr = err as { response?: { data?: unknown } };
  const data = axiosErr?.response?.data;
  if (typeof data === "string" && data) {
    return data;
  }
  return fallback;
}

function Seller() {
  const navigate = useNavigate();
  const { refreshData } = useContext(AppContext);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [orders, setOrders] = useState<SellerOrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSellerData = useCallback(async function () {
    try {
      const [productsRes, ordersRes] = await Promise.all([
        API.get<ProductItem[]>("/seller/products"),
        API.get<SellerOrderItem[]>("/seller/orders"),
      ]);

      const rawProducts = productsRes.data || [];
      const withImages = await Promise.all(
        rawProducts.map(async function (p) {
          try {
            const resp = await API.get<Blob>(`/product/${p.id}/image`, { responseType: "blob" });
            const imageUrl = URL.createObjectURL(resp.data);
            return { ...p, imageUrl };
          } catch {
            return { ...p, imageUrl: unplugged };
          }
        })
      );

      setProducts(withImages);
      setOrders(ordersRes.data || []);
      setError("");
    } catch (err: unknown) {
      setError(extractError(err, "Failed to load seller dashboard"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(
    function () {
      const role = localStorage.getItem("role");
      if (role !== "ROLE_SELLER" && role !== "ROLE_ADMIN") {
        navigate("/");
        return;
      }
      void loadSellerData();
    },
    [navigate, loadSellerData]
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

  async function handleDeleteProduct(id: number) {
    if (!window.confirm("Delete this product listing? This cannot be undone.")) return;
    try {
      await API.delete(`/product/${id}`);
      await Promise.all([loadSellerData(), refreshData()]);
    } catch (err: unknown) {
      setError(extractError(err, "Failed to delete product"));
    }
  }

  async function handleStatusChange(orderId: number, status: string) {
    try {
      await API.patch(`/seller/orders/${orderId}/status`, { status });
      await loadSellerData();
    } catch (err: unknown) {
      setError(extractError(err, "Failed to update order status"));
    }
  }

  let errorBanner = null;
  if (error) {
    errorBanner = <div className="alert alert-danger">{error}</div>;
  }

  let listingsSection;
  if (loading) {
    listingsSection = <div className="text-muted">Loading listings...</div>;
  } else if (products.length === 0) {
    listingsSection = <div className="text-muted">You have no product listings yet.</div>;
  } else {
    listingsSection = (
      <div className="row g-3">
        {products.map(function (p) {
          let stockLabel = `${p.stockQuantity} copies left`;
          let stockBadgeClass = "badge bg-success-subtle text-success border border-success-subtle";
          if (!p.productAvailable || p.stockQuantity <= 0) {
            stockLabel = "Out of stock";
            stockBadgeClass = "badge bg-warning-subtle text-warning border border-warning-subtle";
          }

          let categoryLabel = "General";
          if (p.category) {
            categoryLabel = p.category;
          }

          return (
            <div className="col-12 col-md-6" key={p.id}>
              <div className="card h-100">
                <div className="card-body d-flex align-items-center gap-3">
                  <img src={p.imageUrl || unplugged} alt={p.name} style={{ width: 64, height: 64, objectFit: "cover", borderRadius: 8 }} />
                  <div className="flex-grow-1">
                    <div className="d-flex align-items-center gap-2">
                      <h6 className="mb-0 fw-bold">{p.name}</h6>
                      <span className={stockBadgeClass}>{stockLabel}</span>
                    </div>
                    <div className="text-muted" style={{ fontSize: ".85rem" }}>{p.brand} · {categoryLabel} · ${Number(p.price).toFixed(2)}</div>
                  </div>
                  <div className="d-flex gap-2">
                    <Link to={`/product/update/${p.id}`} className="btn btn-sm btn-outline-secondary">Edit</Link>
                    <button className="btn btn-sm btn-danger" onClick={function () { void handleDeleteProduct(p.id); }}>Delete</button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  let ordersSection;
  if (loading) {
    ordersSection = <div className="text-muted">Loading incoming orders...</div>;
  } else if (orders.length === 0) {
    ordersSection = <div className="text-muted">No incoming orders yet.</div>;
  } else {
    ordersSection = (
      <div className="d-flex flex-column gap-2">
        {orders.map(function (o) {
          let orderDate = "N/A";
          if (o.createdAt) {
            orderDate = new Date(o.createdAt).toLocaleString();
          }

          return (
            <div className="card p-3 d-flex flex-row flex-wrap justify-content-between align-items-center gap-3" key={o.orderItemId}>
              <div>
                <div className="fw-bold">Order #{o.orderId} · {o.productName}</div>
                <div className="text-muted" style={{ fontSize: ".85rem" }}>Buyer: {o.buyerUsername} · ${Number(o.unitPrice).toFixed(2)} · {orderDate}</div>
                <div className="text-muted" style={{ fontSize: ".8rem" }}>License: <code>{o.licenseKey}</code></div>
              </div>
              <div className="d-flex align-items-center gap-2">
                <label className="text-muted mb-0" style={{ fontSize: ".85rem" }}>Status</label>
                <select className="form-select form-select-sm" style={{ width: 150 }} value={o.orderStatus} onChange={function (e) { void handleStatusChange(o.orderId, e.target.value); }}>
                  {ORDER_STATUSES.map(function (status) {
                    return <option key={status} value={status}>{status}</option>;
                  })}
                </select>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="page">
      <div className="container py-3">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <div>
            <h4 className="mb-1 fw-bold">Seller Portal</h4>
            <div className="text-muted" style={{ fontSize: ".9rem" }}>Manage your game listings, stock, and incoming orders</div>
          </div>
          <Link to="/add_product" className="btn btn-primary btn-sm">+ Add Product</Link>
        </div>
        {errorBanner}
        <div className="mb-4">
          <h5 className="mb-3 fw-bold">My Listings &amp; Inventory</h5>
          {listingsSection}
        </div>
        <div>
          <h5 className="mb-3 fw-bold">Incoming Orders</h5>
          {ordersSection}
        </div>
      </div>
    </div>
  );
}

export default Seller;
