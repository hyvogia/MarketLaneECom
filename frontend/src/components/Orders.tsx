import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../axios";
import unplugged from "../assets/unplugged.png";
import type { PurchasedItem } from "../types/models";

function Orders() {
  const navigate = useNavigate();
  const [items, setItems] = useState<PurchasedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(
    function () {
      const token = localStorage.getItem("token");
      if (!token) {
        navigate("/login");
        return;
      }

      const createdUrls: string[] = [];

      async function loadOrders() {
        setLoading(true);
        setError("");

        try {
          const res = await API.get<PurchasedItem[]>("/orders/library");
          const libraryItems = res.data || [];

          const withImages = await Promise.all(
            libraryItems.map(async function (item) {
              try {
                const imgRes = await API.get<Blob>(`/product/${item.productId}/image`, { responseType: "blob" });
                const imageUrl = URL.createObjectURL(imgRes.data);
                createdUrls.push(imageUrl);
                return { ...item, imageUrl };
              } catch {
                return { ...item, imageUrl: unplugged };
              }
            })
          );

          setItems(withImages);
        } catch {
          setError("Failed to load your purchased games.");
        } finally {
          setLoading(false);
        }
      }

      void loadOrders();

      return function () {
        createdUrls.forEach(function (url) {
          if (url.startsWith("blob:")) URL.revokeObjectURL(url);
        });
      };
    },
    [navigate]
  );

  let content;
  if (loading) {
    content = <div className="text-center py-5 text-muted">Loading your orders...</div>;
  } else if (error) {
    content = <div className="alert alert-danger">{error}</div>;
  } else if (items.length === 0) {
    content = (
      <div className="card p-4 text-center">
        <div className="fw-bold mb-2">No purchased games yet</div>
        <div className="text-muted mb-3">Browse the store to buy your first digital game copy.</div>
        <div><Link to="/" className="btn btn-primary btn-sm">Browse Store</Link></div>
      </div>
    );
  } else {
    content = (
      <div className="row g-3">
        {items.map(function (item) {
          let orderLabel = "";
          if (item.orderId !== null) {
            orderLabel = `Order #${item.orderId}`;
          }

          let purchasedDate = "N/A";
          if (item.purchasedAt) {
            purchasedDate = new Date(item.purchasedAt).toLocaleString();
          }

          return (
            <div className="col-12 col-md-6" key={item.id}>
              <div className="card h-100 overflow-hidden">
                <div className="row g-0 h-100">
                  <div className="col-4" style={{ minHeight: 150 }}>
                    <img src={item.imageUrl || unplugged} alt={item.productName} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>
                  <div className="col-8">
                    <div className="card-body d-flex flex-column h-100">
                      <div className="d-flex justify-content-between align-items-start gap-2">
                        <div>
                          <span className="badge bg-success-subtle text-success border border-success-subtle mb-1">Owned</span>
                          <h6 className="card-title mb-1 fw-bold">{item.productName}</h6>
                          <div className="text-muted" style={{ fontSize: ".85rem" }}>{item.brand} · {item.category}</div>
                        </div>
                        <div className="fw-bold">${Number(item.price).toFixed(2)}</div>
                      </div>
                      <div className="mt-auto pt-2">
                        <div className="text-muted" style={{ fontSize: ".8rem" }}>License Key: <code>{item.licenseKey}</code></div>
                        <div className="text-muted" style={{ fontSize: ".78rem" }}>{orderLabel} · Purchased {purchasedDate}</div>
                      </div>
                    </div>
                  </div>
                </div>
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
            <h4 className="mb-1 fw-bold">My Orders &amp; Library</h4>
            <div className="text-muted" style={{ fontSize: ".9rem" }}>Purchased digital game copies</div>
          </div>
          <Link to="/" className="btn btn-outline-secondary btn-sm">Back to Store</Link>
        </div>
        {content}
      </div>
    </div>
  );
}

export default Orders;
