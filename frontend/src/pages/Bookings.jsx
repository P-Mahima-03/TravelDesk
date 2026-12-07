import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import CustomerReviewManagement from "../components/CustomerReviewManagement";
import ItineraryManagement from "../components/ItineraryManagement";
import PaymentManagement from "../components/PaymentManagement";
import TravellerManagement from "../components/TravellerManagement";
import { cancelBooking, createBooking, getBookings } from "../services/bookingService";
import { getCurrentUser, getPackages } from "../services/packageService";
import "../styles/Bookings.css";
import "../styles/Destinations.css";
import "../styles/ReviewManagement.css";

const customerStatusesThatCanBeCancelled = new Set(["PENDING", "CONFIRMED"]);

function getErrorMessage(error) {
  const serverMessage = error?.response?.data?.message;
  if (typeof serverMessage === "string" && serverMessage.trim()) {
    return serverMessage.trim();
  }

  return error?.message || "The request could not be completed. Please try again.";
}

function formatPrice(price) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: "USD",
  }).format(price);
}

function formatTravelDate(date) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(new Date(`${date}T00:00:00`));
}

function getTomorrowDate() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const year = tomorrow.getFullYear();
  const month = String(tomorrow.getMonth() + 1).padStart(2, "0");
  const day = String(tomorrow.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function Bookings() {
  const [searchParams] = useSearchParams();
  const [retryCount, setRetryCount] = useState(0);
  const [role, setRole] = useState("");
  const [bookings, setBookings] = useState([]);
  const [packages, setPackages] = useState([]);
  const [selectedPackageId, setSelectedPackageId] = useState(
    () => searchParams.get("packageId") ?? "",
  );
  const [travelDate, setTravelDate] = useState("");
  const [numberOfTravellers, setNumberOfTravellers] = useState("1");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const isCustomer = role === "CUSTOMER";
  const canViewBookings = isCustomer || role === "ADMIN" || role === "TRAVEL_AGENT";
  const selectedPackage = packages.find(
    (travelPackage) => String(travelPackage.id) === selectedPackageId,
  );

  useEffect(() => {
    let isCurrent = true;

    async function loadBookings() {
      setIsLoading(true);
      setLoadError("");

      try {
        const currentUser = await getCurrentUser();
        if (!isCurrent) {
          return;
        }

        setRole(currentUser.role ?? "");
        if (
          currentUser.role !== "CUSTOMER"
          && currentUser.role !== "ADMIN"
          && currentUser.role !== "TRAVEL_AGENT"
        ) {
          return;
        }

        const bookingResults = await getBookings();
        if (!isCurrent) {
          return;
        }
        setBookings(bookingResults);

        if (currentUser.role === "CUSTOMER") {
          const packageResults = await getPackages();
          if (isCurrent) {
            setPackages(packageResults);
          }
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

    loadBookings();

    return () => {
      isCurrent = false;
    };
  }, [retryCount]);

  async function handleSubmit(event) {
    event.preventDefault();
    setActionError("");
    setFeedback("");

    const travellers = Number(numberOfTravellers);
    if (!selectedPackage) {
      setActionError("Select an active travel package.");
      return;
    }
    if (!travelDate || travelDate < getTomorrowDate()) {
      setActionError("Choose a travel date in the future.");
      return;
    }
    if (!Number.isInteger(travellers) || travellers < 1) {
      setActionError("Number of travellers must be a positive whole number.");
      return;
    }
    if (
      selectedPackage.maxCapacity != null
      && travellers > selectedPackage.maxCapacity
    ) {
      setActionError(
        `This package allows up to ${selectedPackage.maxCapacity} travellers.`,
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const booking = await createBooking({
        packageId: Number(selectedPackageId),
        travelDate,
        numberOfTravellers: travellers,
      });
      setBookings((current) => [booking, ...current]);
      setFeedback("Your booking has been created.");
      setTravelDate("");
      setNumberOfTravellers("1");
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCancel(booking) {
    setActionError("");
    setFeedback("");
    setCancellingId(booking.id);

    try {
      const updatedBooking = await cancelBooking(booking.id);
      setBookings((current) => current.map((item) => (
        item.id === booking.id ? updatedBooking : item
      )));
      setFeedback(`Booking ${booking.bookingReference} was cancelled.`);
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <main className="destinations-page bookings-page">
      <header className="destinations-header">
        <Link to="/" className="destinations-brand">TravelDesk</Link>
        <nav className="package-page-nav">
          {role === "ADMIN" && (
            <Link to="/reviews/manage" className="destinations-home-link">
              Review moderation
            </Link>
          )}
          <Link to="/packages" className="destinations-home-link">
            Explore packages
          </Link>
          <Link to="/" className="destinations-home-link">
            Back to home
          </Link>
        </nav>
      </header>

      <section className="destinations-intro">
        <span className="eyebrow">
          {isCustomer ? "YOUR TRAVEL PLANS" : "BOOKING OPERATIONS"}
        </span>
        <h1>{isCustomer ? "Your bookings" : "Booking management"}</h1>
        <p>
          {isCustomer
            ? "Review your trips and manage upcoming reservations."
            : "Review customer reservations and their current status."}
        </p>
      </section>

      {isLoading ? (
        <section className="destination-results">
          <p className="destination-state" role="status">Loading bookings...</p>
        </section>
      ) : loadError ? (
        <section className="destination-results">
          <div className="destination-state destination-state--error">
            <p role="alert">{loadError}</p>
            <button
              type="button"
              className="package-retry-button"
              onClick={() => {
                setIsLoading(true);
                setLoadError("");
                setRetryCount((current) => current + 1);
              }}
            >
              Retry
            </button>
          </div>
        </section>
      ) : !canViewBookings ? (
        <section className="destination-results">
          <p className="destination-state destination-state--error" role="alert">
            Booking management is available to customers, administrators, and
            travel agents only.
          </p>
        </section>
      ) : (
        <>
          {isCustomer && (
            <section className="booking-form-section">
              <h2>Book a travel package</h2>
              {packages.length === 0 ? (
                <p className="booking-form-note">
                  No active travel packages are available right now. Browse again
                  later to plan your trip.
                </p>
              ) : (
                <form className="booking-form" onSubmit={handleSubmit}>
                  <label>
                    Travel package
                    <select
                      name="packageId"
                      value={selectedPackageId}
                      onChange={(event) => setSelectedPackageId(event.target.value)}
                      required
                    >
                      <option value="">Select a package</option>
                      {packages.map((travelPackage) => (
                        <option key={travelPackage.id} value={travelPackage.id}>
                          {travelPackage.title} — {travelPackage.destinationName}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Travel date
                    <input
                      name="travelDate"
                      type="date"
                      min={getTomorrowDate()}
                      value={travelDate}
                      onChange={(event) => setTravelDate(event.target.value)}
                      required
                    />
                  </label>
                  <label>
                    Number of travellers
                    <input
                      name="numberOfTravellers"
                      type="number"
                      min="1"
                      max={selectedPackage?.maxCapacity ?? undefined}
                      step="1"
                      value={numberOfTravellers}
                      onChange={(event) => setNumberOfTravellers(event.target.value)}
                      required
                    />
                  </label>
                  {selectedPackage && (
                    <p className="booking-price-estimate">
                      From {formatPrice(selectedPackage.basePrice)} per traveller
                    </p>
                  )}
                  {actionError && (
                    <p className="booking-message booking-message--error" role="alert">
                      {actionError}
                    </p>
                  )}
                  <button
                    className="booking-submit-button"
                    type="submit"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Booking..." : "Book package"}
                  </button>
                </form>
              )}
            </section>
          )}

          {(feedback || (actionError && (!isCustomer || packages.length === 0))) && (
            <p
              className={`booking-message ${actionError ? "booking-message--error" : ""}`}
              role={actionError ? "alert" : "status"}
            >
              {actionError || feedback}
            </p>
          )}

          <section className="booking-list-section">
            <h2>{isCustomer ? "Your reservations" : "All reservations"}</h2>
            {bookings.length === 0 ? (
              <div className="destination-state booking-empty-state">
                <p>
                  {isCustomer
                    ? "You have no bookings yet. Choose a package above to get started."
                    : "There are no bookings to display yet."}
                </p>
                {isCustomer && (
                  <Link to="/packages" className="package-details-link">
                    Explore packages
                  </Link>
                )}
              </div>
            ) : (
              <div className="booking-table-wrapper">
                <table className="booking-table">
                  <thead>
                    <tr>
                      <th scope="col">Booking reference</th>
                      <th scope="col">Package</th>
                      <th scope="col">Travel date</th>
                      <th scope="col">Travellers</th>
                      <th scope="col">Total price</th>
                      <th scope="col">Status</th>
                      <th scope="col">Traveller details</th>
                      <th scope="col">Itinerary</th>
                      <th scope="col">Payments</th>
                      {isCustomer && <th scope="col">Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((booking) => {
                      const status = String(booking.status ?? "").toUpperCase();
                      const canCancel = isCustomer
                        && customerStatusesThatCanBeCancelled.has(status);

                      return (
                        <tr key={booking.id}>
                          <td data-label="Booking reference">
                            <span className="booking-reference">
                              {booking.bookingReference}
                            </span>
                          </td>
                          <td data-label="Package">
                            <span className="booking-package-title">
                              {booking.packageTitle}
                            </span>
                            <span className="booking-package-destination">
                              {booking.destinationName}
                            </span>
                          </td>
                          <td data-label="Travel date">
                            {formatTravelDate(booking.travelDate)}
                          </td>
                          <td data-label="Travellers">
                            {booking.numberOfTravellers}
                          </td>
                          <td data-label="Total price">
                            {formatPrice(booking.totalAmount)}
                          </td>
                          <td data-label="Status">
                            <span
                              className={`booking-status booking-status--${status.toLowerCase()}`}
                            >
                              {status}
                            </span>
                          </td>
                          <td data-label="Traveller details">
                            <TravellerManagement
                              booking={booking}
                              canManage={canViewBookings}
                            />
                          </td>
                          <td data-label="Itinerary">
                            <ItineraryManagement
                              booking={booking}
                              canManage={canViewBookings}
                            />
                          </td>
                          <td data-label="Payments">
                            <PaymentManagement
                              booking={booking}
                              role={role}
                            />
                          </td>
                          {isCustomer && (
                            <td data-label="Actions">
                              {canCancel ? (
                                <button
                                  type="button"
                                  className="booking-cancel-button"
                                  disabled={cancellingId !== null}
                                  onClick={() => handleCancel(booking)}
                                >
                                  {cancellingId === booking.id
                                    ? "Cancelling..."
                                    : "Cancel booking"}
                                </button>
                              ) : (
                                <span className="booking-action-unavailable">
                                  Not available
                                </span>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          {isCustomer && (
            <CustomerReviewManagement bookings={bookings} packages={packages} />
          )}
        </>
      )}
    </main>
  );
}

export default Bookings;
