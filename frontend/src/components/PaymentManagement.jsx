import { useEffect, useState } from "react";
import {
  createPaymentAttempt,
  getBookingPayments,
  markPaymentFailed,
} from "../services/paymentService";
import "../styles/PaymentManagement.css";

const paymentMethods = [
  ["CARD", "Card"],
  ["UPI", "UPI"],
  ["NET_BANKING", "Net banking"],
  ["WALLET", "Wallet"],
];

function getErrorMessage(error) {
  const serverMessage = error?.response?.data?.message;
  if (typeof serverMessage === "string" && serverMessage.trim()) {
    return serverMessage.trim();
  }

  return error?.message || "The request could not be completed. Please try again.";
}

function formatAmount(amount, currency) {
  const value = Number(amount);
  if (!Number.isFinite(value)) {
    return `${currency || "Currency unavailable"} ${amount ?? "Not available"}`;
  }
  if (!/^[A-Z]{3}$/.test(currency ?? "")) {
    return `${currency || "Currency unavailable"} ${value.toFixed(2)}`;
  }

  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
  }).format(value);
}

function formatCreatedAt(value) {
  if (!value) {
    return "Not available";
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function PaymentManagement({ booking, role }) {
  const [payments, setPayments] = useState([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [actionError, setActionError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [updatingPaymentId, setUpdatingPaymentId] = useState(null);
  const panelId = `booking-payments-${booking.id}`;
  const isCustomer = role === "CUSTOMER";
  const isManager = role === "ADMIN" || role === "TRAVEL_AGENT";
  const bookingStatus = String(booking.status ?? "").toUpperCase();
  const canCreateAttempt = isCustomer
    && bookingStatus !== "CANCELLED"
    && bookingStatus !== "COMPLETED";

  useEffect(() => {
    if (!isExpanded) {
      return undefined;
    }

    let isCurrent = true;

    async function loadPayments() {
      setIsLoading(true);
      setLoadError("");

      try {
        const results = await getBookingPayments(booking.id);
        if (isCurrent) {
          setPayments(results);
        }
      } catch (requestError) {
        if (isCurrent) {
          setLoadError(getErrorMessage(requestError));
        }
      } finally {
        if (isCurrent) {
          setIsLoading(false);
        }
      }
    }

    loadPayments();

    return () => {
      isCurrent = false;
    };
  }, [booking.id, isExpanded, retryCount]);

  async function handleCreatePayment(event) {
    event.preventDefault();
    setActionError("");
    setFeedback("");
    setIsCreating(true);

    try {
      const payment = await createPaymentAttempt(booking.id, paymentMethod);
      setPayments((current) => [payment, ...current]);
      setPaymentMethod("");
      setFeedback("Pending payment record created. No payment has been processed.");
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    } finally {
      setIsCreating(false);
    }
  }

  async function handleMarkFailed(payment) {
    setActionError("");
    setFeedback("");
    setUpdatingPaymentId(payment.id);

    try {
      const updatedPayment = await markPaymentFailed(payment.id);
      setPayments((current) => current.map((item) => (
        item.id === payment.id ? updatedPayment : item
      )));
      setFeedback(`Payment ${payment.transactionReference} marked as failed.`);
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    } finally {
      setUpdatingPaymentId(null);
    }
  }

  return (
    <div className="payment-management">
      <button
        type="button"
        className="payment-toggle-button"
        aria-expanded={isExpanded}
        aria-controls={panelId}
        onClick={() => setIsExpanded((current) => !current)}
      >
        {isExpanded ? "Hide payments" : "Manage payments"}
      </button>

      <section
        id={panelId}
        className="payment-panel"
        hidden={!isExpanded}
        aria-label={`Payments for booking ${booking.bookingReference}`}
      >
        <p className="payment-gateway-notice">
          Payment processing is not connected to a gateway. Creating a payment
          record does not charge you; new attempts remain pending until confirmed
          by an integrated provider.
        </p>

        {isLoading ? (
          <p className="payment-state" role="status">Loading payments...</p>
        ) : loadError ? (
          <div className="payment-load-error">
            <p role="alert">{loadError}</p>
            <button
              type="button"
              className="payment-retry-button"
              onClick={() => setRetryCount((current) => current + 1)}
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {actionError && (
              <p className="payment-error" role="alert">{actionError}</p>
            )}
            {feedback && (
              <p className="payment-feedback" role="status">{feedback}</p>
            )}

            {payments.length === 0 ? (
              <p className="payment-state payment-empty-state">
                No payment records for this booking.
              </p>
            ) : (
              <div className="payment-list">
                {payments.map((payment) => {
                  const status = String(payment.paymentStatus ?? "").toUpperCase();

                  return (
                    <article className="payment-card" key={payment.id}>
                      <div className="payment-card-header">
                        <div>
                          <p className="payment-reference-label">
                            Internal payment reference
                          </p>
                          <h3>{payment.transactionReference}</h3>
                        </div>
                        <span
                          className={`payment-status payment-status--${status.toLowerCase()}`}
                        >
                          {status || "UNKNOWN"}
                        </span>
                      </div>
                      <dl className="payment-facts">
                        <div>
                          <dt>Amount</dt>
                          <dd>{formatAmount(payment.amount, payment.currency)}</dd>
                        </div>
                        <div>
                          <dt>Payment method</dt>
                          <dd>{payment.paymentMethod || "Not specified"}</dd>
                        </div>
                        <div>
                          <dt>Created</dt>
                          <dd>{formatCreatedAt(payment.createdAt)}</dd>
                        </div>
                      </dl>
                      {isManager && status === "PENDING" && (
                        <button
                          type="button"
                          className="payment-fail-button"
                          disabled={updatingPaymentId !== null}
                          onClick={() => handleMarkFailed(payment)}
                        >
                          {updatingPaymentId === payment.id
                            ? "Updating..."
                            : "Mark failed"}
                        </button>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            {canCreateAttempt && (
              <form className="payment-create-form" onSubmit={handleCreatePayment}>
                <h3>Create a payment record</h3>
                <label>
                  Payment method
                  <select
                    value={paymentMethod}
                    onChange={(event) => setPaymentMethod(event.target.value)}
                    required
                  >
                    <option value="">Select a method</option>
                    {paymentMethods.map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
                <button type="submit" disabled={isCreating}>
                  {isCreating ? "Creating..." : "Create pending payment"}
                </button>
              </form>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export default PaymentManagement;
