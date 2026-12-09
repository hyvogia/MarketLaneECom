import { useContext, useEffect, useState } from "react";
import { Button } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import API from "../axios";
import AppContext from "../Context/Context";
import unplugged from "../assets/unplugged.png";
import CheckoutPopup from "./CheckoutPopup";
import type { CartItem, CheckoutResponse, ProductItem } from "../types/models";

function Cart() {
  const { cart, credit, ownedProductIds, removeFromCart, clearCart, refreshData, refreshAccountState } = useContext(AppContext);
  const navigate = useNavigate();

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [totalPrice, setTotalPrice] = useState(0);
  const [showModal, setShowModal] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(
    function () {
      const role = localStorage.getItem("role");
      if (role !== "ROLE_USER" && role !== "ROLE_ADMIN") {
        navigate("/login");
      }
    },
    [navigate]
  );

  useEffect(
    function () {
      async function fetchImagesAndUpdateCart() {
        try {
          const response = await API.get<ProductItem[]>("/products");
          const backendProductIds = response.data.map(function (p) {
            return p.id;
          });

          const validCartItems = cart.filter(function (item) {
            return backendProductIds.includes(item.id) && !ownedProductIds.includes(item.id);
          });
          const itemsWithImages = await Promise.all(
            validCartItems.map(async function (item) {
              try {
                const resp = await API.get<Blob>(`/product/${item.id}/image`, { responseType: "blob" });
                const imageUrl = URL.createObjectURL(resp.data);
                return { ...item, quantity: 1, imageUrl };
              } catch {
                return { ...item, quantity: 1, imageUrl: null };
              }
            })
          );

          setCartItems(itemsWithImages);
        } catch {
          console.error("Error fetching product data");
        }
      }

      if (cart.length) {
        void fetchImagesAndUpdateCart();
      } else {
        setCartItems([]);
      }
    },
    [cart, ownedProductIds]
  );

  useEffect(
    function () {
      const total = cartItems.reduce(function (acc, item) {
        return acc + Number(item.price);
      }, 0);
      setTotalPrice(total);
    },
    [cartItems]
  );

  function handleRemoveFromCart(itemId: number) {
    if (!window.confirm("Remove this item from cart?")) return;
    removeFromCart(itemId);
    setCartItems(
      cartItems.filter(function (item) {
        return item.id !== itemId;
      })
    );
  }

  async function handleCheckout() {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    setCheckoutError("");
    setSubmitting(true);

    try {
      await API.post<CheckoutResponse>("/orders/checkout", {
        productIds: cartItems.map(function (item) {
          return item.id;
        }),
      });

      clearCart();
      setCartItems([]);
      setShowModal(false);
      await Promise.all([refreshData(), refreshAccountState()]);
      navigate("/orders");
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: unknown } };
      const data = axiosErr?.response?.data;
      if (typeof data === "string" && data) {
        setCheckoutError(data);
      } else {
        setCheckoutError("Checkout failed. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  function openCheckoutModal() {
    setCheckoutError("");
    setShowModal(true);
  }

  function closeCheckoutModal() {
    setShowModal(false);
  }

  let creditDisplay = "$0.00";
  if (credit !== null) {
    creditDisplay = `$${credit.toFixed(2)}`;
  }

  let bodyContent;
  if (cartItems.length === 0) {
    bodyContent = <div className="text-center p-4">Your cart is empty</div>;
  } else {
    bodyContent = (
      <div className="row g-3">
        <div className="col-12 col-md-8">
          {cartItems.map(function (item) {
            return (
              <div key={item.id} className="card mb-3">
                <div className="row g-0 align-items-center">
                  <div className="col-4 col-md-3" style={{ maxHeight: 140, overflow: "hidden" }}>
                    <img src={item.imageUrl || unplugged} alt={item.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>
                  <div className="col-8 col-md-9">
                    <div className="card-body d-flex flex-column">
                      <div className="d-flex justify-content-between align-items-start">
                        <div>
                          <h6 className="card-title mb-1">{item.name}</h6>
                          <p className="text-muted mb-0" style={{ fontSize: ".9rem" }}>{item.brand}</p>
                        </div>
                        <button className="btn btn-sm btn-outline-danger" onClick={function () { handleRemoveFromCart(item.id); }}><i className="bi bi-trash3-fill"></i></button>
                      </div>
                      <div className="mt-2 d-flex justify-content-between align-items-center">
                        <span className="badge bg-secondary text-white">1 Digital Copy</span>
                        <div style={{ fontWeight: 700 }}>${Number(item.price).toFixed(2)}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="col-12 col-md-4">
          <div className="card p-3">
            <h5>Order Summary</h5>
            <div className="d-flex justify-content-between my-2">
              <div>Available Credit</div>
              <div><strong>{creditDisplay}</strong></div>
            </div>
            <div className="d-flex justify-content-between my-2">
              <div>Items</div>
              <div>{cartItems.length}</div>
            </div>
            <div className="d-flex justify-content-between my-2">
              <div>Total</div>
              <div style={{ fontWeight: 800 }}>${totalPrice.toFixed(2)}</div>
            </div>
            <Button variant="primary" className="w-100 mt-2" onClick={openCheckoutModal}>Checkout</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ marginTop: 80, padding: 20 }}>
      <h3 className="mb-3">Shopping Bag</h3>
      {bodyContent}
      <CheckoutPopup show={showModal} handleClose={closeCheckoutModal} cartItems={cartItems} totalPrice={totalPrice} credit={credit} checkoutError={checkoutError} submitting={submitting} handleCheckout={handleCheckout} />
    </div>
  );
}

export default Cart;
