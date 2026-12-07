
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getBookings } from "../services/bookingService";
import { getAllPayments } from "../services/paymentService";
import { getCurrentUser } from "../services/packageService";
import "../styles/AdminDashboard.css";

function formatMoney(amount, currency) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(value) {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Not available"
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

function AdminDashboard() {
  const [role, setRole] = useState("");
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const user = await getCurrentUser();
        if (!active) return;

        setRole(user?.role ?? "");
        if (user?.role !== "ADMIN") return;

        const [bookingData, paymentData] = await Promise.all([
          getBookings(),
          getAllPayments(),
        ]);

        if (!active) return;
        setBookings(bookingData);
        setPayments(paymentData);
      } catch (err) {
        if (active) {
          setError(err?.response?.data?.message || err.message ||
            "Unable to load dashboard.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => { active = false; };
  }, [retry]);

  const successfulPayments = payments.filter(
    (payment) => payment.paymentStatus === "SUCCESS",
  );

  const revenueByCurrency = successfulPayments.reduce((totals, payment) => {
    const currency = payment.currency || "USD";
    totals[currency] = (totals[currency] || 0) + Number(payment.amount || 0);
    return totals;
  }, {});

  const statusCounts = bookings.reduce((counts, booking) => {
    counts[booking.status] = (counts[booking.status] || 0) + 1;
    return counts;
  }, {});

  const recentBookings = [...bookings]
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 8);

  if (loading) {
    return <main className="admin-dashboard"><p role="status">Loading dashboard...</p></main>;
  }

  if (role !== "ADMIN" && !error) {
    return <main className="admin-dashboard"><p role="alert">Access denied. Admin privileges required.</p><Link to="/">Go home</Link></main>;
  }

  return (
    <main className="admin-dashboard">
      <header className="admin-dashboard-header">
        <div>
          <span className="admin-eyebrow">TRAVELDESK ADMINISTRATION</span>
          <h1>Dashboard</h1>
          <p>Overview of bookings and payment activity.</p>
        </div>
        <nav>
          <Link to="/">Home</Link>
          <Link to="/bookings">Bookings</Link>
          <Link to="/reviews/manage">Reviews</Link>
        </nav>
      </header>

      {error ? (
        <section className="admin-error" role="alert">
          <p>{error}</p>
          <button onClick={() => setRetry((value) => value + 1)}>Retry</button>
        </section>
      ) : (
        <>
          <section className="admin-metrics">
            <article className="admin-metric">
              <span>Total bookings</span>
              <strong>{bookings.length}</strong>
            </article>
            <article className="admin-metric">
              <span>Total travellers</span>
              <strong>{bookings.reduce((sum, item) => sum + (Number(item.numberOfTravellers) || 0), 0)}</strong>
            </article>
            <article className="admin-metric">
              <span>Successful payments</span>
              <strong>{successfulPayments.length}</strong>
            </article>
            <article className="admin-metric">
              <span>Payment revenue</span>
              {Object.keys(revenueByCurrency).length ? (
                Object.entries(revenueByCurrency).map(([currency, amount]) => (
                  <strong key={currency}>{formatMoney(amount, currency)}</strong>
                ))
              ) : <strong>—</strong>}
            </article>
          </section>

          <section className="admin-panel">
            <h2>Booking status</h2>
            <div className="admin-status-grid">
              {["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED"].map((status) => (
                <article key={status}>
                  <span>{status}</span>
                  <strong>{statusCounts[status] || 0}</strong>
                </article>
              ))}
            </div>
          </section>

          <section className="admin-panel">
            <div className="admin-panel-heading">
              <h2>Recent bookings</h2>
              <Link to="/bookings">View bookings</Link>
            </div>
            {recentBookings.length === 0 ? (
              <p>No bookings available yet.</p>
            ) : (
              <div className="admin-table-wrapper">
                <table className="admin-booking-table">
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Customer</th>
                      <th>Package</th>
                      <th>Travel date</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentBookings.map((booking) => (
                      <tr key={booking.id}>
                        <td>{booking.bookingReference}</td>
                        <td>{booking.customerName}</td>
                        <td>{booking.packageTitle}</td>
                        <td>{formatDate(booking.travelDate)}</td>
                        <td>{Number(booking.totalAmount || 0).toFixed(2)}</td>
                        <td><span className={`admin-status admin-status--${String(booking.status).toLowerCase()}`}>{booking.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}

export default AdminDashboard;
