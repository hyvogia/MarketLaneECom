import { useContext, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import API from "../axios";
import AppContext from "../Context/Context";
import unplugged from "../assets/unplugged.png";
import AddedToCartModal from "./AddedToCartModal";
import type { ProductItem } from "../types/models";

function Product() {
  const { id } = useParams<{ id: string }>();
  const { cart, ownedProductIds, addToCart, removeFromCart, refreshData } = useContext(AppContext);
  const navigate = useNavigate();

  const [product, setProduct] = useState<ProductItem | null>(null);
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(Boolean(id));
  const [notFound, setNotFound] = useState(false);
  const [showAddedModal, setShowAddedModal] = useState(false);
  const [addedProduct, setAddedProduct] = useState<ProductItem | null>(null);
  const role = localStorage.getItem("role") || "";
  const username = localStorage.getItem("username") || "";

  useEffect(
    function () {
      if (!id) return;

      async function fetchImage() {
        try {
          const resp = await API.get<Blob>(`/product/${id}/image`, { responseType: "blob" });
          setImageUrl(URL.createObjectURL(resp.data));
        } catch {
          setImageUrl(unplugged);
        }
      }

      async function fetchProduct() {
        try {
          const response = await API.get<ProductItem>(`/product/${id}`);
          if (response.data) {
            setProduct(response.data);
            setNotFound(false);
            if (response.data.imageName) await fetchImage();
          } else {
            setProduct(null);
            setNotFound(true);
          }
        } catch {
          setProduct(null);
          setNotFound(true);
        } finally {
          setLoading(false);
        }
      }

      void fetchProduct();
    },
    [id]
  );

  async function deleteProduct() {
    if (!id) return;
    if (!window.confirm("Delete this product? This action cannot be undone.")) return;

    try {
      await API.delete(`/product/${id}`);
      removeFromCart(Number(id));
      await refreshData();
      navigate("/");
    } catch {
      console.error("Error deleting product");
    }
  }

  function handleEditClick() {
    if (id) navigate(`/product/update/${id}`);
  }

  function handleDeleteClick() {
    void deleteProduct();
  }

  function handleAddToCart() {
    if (!product) return;
    addToCart(product);
    setAddedProduct({ ...product, imageUrl });
    setShowAddedModal(true);
  }

  function closeModal() {
    setShowAddedModal(false);
  }

  if (!id || notFound) {
    return (
      <div className="container text-center" style={{ padding: "6rem" }}>
        <h3 className="mb-2">Product not found</h3>
        <p className="text-muted mb-3">The requested product does not exist or was removed.</p>
        <Link to="/" className="btn btn-primary btn-sm">Back to Store</Link>
      </div>
    );
  }

  if (loading || !product) {
    return <h2 className="text-center" style={{ padding: "6rem" }}>Loading...</h2>;
  }

  const isOwned = ownedProductIds.includes(product.id);
  const isInCart = cart.some(function (item) {
    return item.id === product.id;
  });

  let actionLabel = "Add to cart";
  let actionDisabled = false;
  let actionClass = "btn btn-primary btn-chopsic";
  if (isOwned) {
    actionLabel = "Owned (In Orders)";
    actionDisabled = true;
    actionClass = "btn btn-success btn-chopsic";
  } else if (isInCart) {
    actionLabel = "In cart";
    actionDisabled = true;
  } else if (!product.productAvailable) {
    actionLabel = "Out of stock";
    actionDisabled = true;
  }

  const canManage = role === "ROLE_ADMIN" || (role === "ROLE_SELLER" && product.sellerUsername === username);
  let adminActions = null;
  if (canManage) {
    adminActions = (
      <>
        <button className="btn btn-outline-secondary" onClick={handleEditClick}>Edit</button>
        <button className="btn btn-danger" onClick={handleDeleteClick}>Delete</button>
      </>
    );
  }

  let sellerDisplay = "MarketLane";
  if (product.sellerUsername) {
    sellerDisplay = product.sellerUsername;
  }

  let listedDate = "N/A";
  if (product.releaseDate) {
    listedDate = new Date(product.releaseDate).toLocaleDateString();
  }

  return (
    <div className="container" style={{ marginTop: 80 }}>
      <div className="row g-4">
        <div className="col-lg-5">
          <div className="card">
            <div style={{ height: 320, overflow: "hidden" }}>
              <img src={imageUrl || unplugged} alt={product.imageName || product.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
          </div>
        </div>

        <div className="col-lg-7">
          <div className="card p-3">
            <div className="d-flex justify-content-between align-items-start mb-2">
              <div>
                <div className="text-muted" style={{ fontSize: ".9rem" }}>{product.category}</div>
                <h2 style={{ margin: 0, textTransform: "capitalize" }}>{product.name}</h2>
                <div className="text-muted">{product.brand}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "1.5rem", fontWeight: 800 }}>${product.price}</div>
                <div className="text-muted" style={{ fontSize: ".85rem" }}>Copies available: {product.stockQuantity}</div>
              </div>
            </div>

            <hr />

            <div style={{ marginBottom: 12 }}>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>Description</div>
              <div className="text-muted">{product.description}</div>
            </div>

            <div className="d-flex gap-2 mt-3">
              <button className={actionClass} onClick={handleAddToCart} disabled={actionDisabled}>{actionLabel}</button>
              {adminActions}
            </div>

            <div className="mt-3 text-muted" style={{ fontSize: ".85rem" }}>Seller: {sellerDisplay} · Listed: {listedDate}</div>
          </div>
        </div>
      </div>
      <AddedToCartModal show={showAddedModal} onClose={closeModal} product={addedProduct} />
    </div>
  );
}

export default Product;
