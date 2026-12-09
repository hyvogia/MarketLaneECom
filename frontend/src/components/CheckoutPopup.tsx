import { Button, Modal } from "react-bootstrap";
import unplugged from "../assets/unplugged.png";
import type { CartItem } from "../types/models";

interface CheckoutPopupProps {
  show: boolean;
  handleClose: () => void;
  cartItems: CartItem[];
  totalPrice: number;
  credit: number | null;
  checkoutError: string;
  submitting: boolean;
  handleCheckout: () => Promise<void> | void;
}

function CheckoutPopup({ show, handleClose, cartItems, totalPrice, credit, checkoutError, submitting, handleCheckout }: CheckoutPopupProps) {
  let currentCreditText = "$0.00";
  let remainingCreditText = "N/A";
  let insufficientCredit = false;
  if (credit !== null) {
    currentCreditText = `$${credit.toFixed(2)}`;
    const remaining = credit - totalPrice;
    remainingCreditText = `$${remaining.toFixed(2)}`;
    if (remaining < 0) {
      insufficientCredit = true;
    }
  }

  let errorAlert = null;
  if (checkoutError) {
    errorAlert = <div className="alert alert-danger mt-2 mb-0">{checkoutError}</div>;
  }

  let confirmLabel = "Confirm Purchase";
  if (submitting) {
    confirmLabel = "Processing...";
  }

  return (
    <div className="checkoutPopup">
      <Modal show={show} onHide={handleClose}>
        <Modal.Header closeButton>
          <Modal.Title>Checkout</Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <div className="checkout-items">
            {cartItems.map(function (item) {
              return (
                <div key={item.id} className="checkout-item" style={{ display: "flex", marginBottom: "10px" }}>
                  <img src={item.imageUrl || unplugged} alt={item.name} className="cart-item-image" style={{ width: "120px", marginRight: "12px", borderRadius: "6px", objectFit: "cover" }} />
                  <div>
                    <b><p className="mb-1">{item.name}</p></b>
                    <p className="mb-1 text-muted">Digital Game Copy (1 License)</p>
                    <p className="mb-0">Price: ${Number(item.price).toFixed(2)}</p>
                  </div>
                </div>
              );
            })}
            <hr />
            <div className="d-flex justify-content-between">
              <span>Current Credit:</span>
              <strong>{currentCreditText}</strong>
            </div>
            <div className="d-flex justify-content-between mt-1">
              <span>Order Total:</span>
              <strong>${totalPrice.toFixed(2)}</strong>
            </div>
            <div className="d-flex justify-content-between mt-1">
              <span>Credit After Purchase:</span>
              <strong>{remainingCreditText}</strong>
            </div>
            {errorAlert}
          </div>
        </Modal.Body>

        <Modal.Footer>
          <Button variant="secondary" onClick={handleClose} disabled={submitting}>Close</Button>
          <Button variant="primary" onClick={handleCheckout} disabled={submitting || insufficientCredit}>{confirmLabel}</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

export default CheckoutPopup;
