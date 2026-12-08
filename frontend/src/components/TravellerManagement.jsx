import { useEffect, useState } from "react";
import {
  createBookingTraveller,
  getBookingTravellers,
  updateBookingTraveller,
} from "../services/travellerService";

const genders = [
  ["FEMALE", "Female"],
  ["MALE", "Male"],
  ["NON_BINARY", "Non-binary"],
  ["OTHER", "Other"],
  ["PREFER_NOT_TO_SAY", "Prefer not to say"],
];

const emptyForm = {
  fullName: "",
  dateOfBirth: "",
  gender: "",
  passportNumber: "",
};

function getErrorMessage(error) {
  const serverMessage = error?.response?.data?.message;
  if (typeof serverMessage === "string" && serverMessage.trim()) {
    return serverMessage.trim();
  }

  return error?.message || "The request could not be completed. Please try again.";
}

function formatDate(date) {
  if (!date) {
    return "Not provided";
  }

  const parsedDate = new Date(`${date}T00:00:00`);
  if (Number.isNaN(parsedDate.getTime())) {
    return "Not provided";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(parsedDate);
}

function formatGender(gender) {
  if (!gender) {
    return "Not provided";
  }

  return String(gender ?? "")
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getTodayDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function TravellerManagement({ booking, canManage }) {
  const [travellers, setTravellers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const capacity = Number(booking.numberOfTravellers) || 0;
  const panelId = `booking-travellers-${booking.id}`;

  useEffect(() => {
    let isCurrent = true;

    async function loadTravellers() {
      setIsLoading(true);
      setLoadError("");

      try {
        const results = await getBookingTravellers(booking.id);
        if (isCurrent) {
          setTravellers(results);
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

    loadTravellers();

    return () => {
      isCurrent = false;
    };
  }, [booking.id, retryCount]);

  function startEditing(traveller) {
    setIsFormOpen(true);
    setEditingId(traveller.id);
    setForm({
      fullName: traveller.fullName ?? "",
      dateOfBirth: traveller.dateOfBirth ?? "",
      gender: traveller.gender ?? "",
      passportNumber: traveller.passportNumber ?? "",
    });
    setFormError("");
    setFeedback("");
  }

  function cancelEditing() {
    setIsFormOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    setFeedback("");
    setIsSaving(true);

    const travellerData = {
      fullName: form.fullName.trim(),
      dateOfBirth: form.dateOfBirth,
      gender: form.gender,
      passportNumber: form.passportNumber.trim() || null,
    };

    try {
      if (editingId === null) {
        const traveller = await createBookingTraveller(booking.id, travellerData);
        setTravellers((current) => [...current, traveller]);
        setFeedback("Traveller details added.");
      } else {
        const traveller = await updateBookingTraveller(
          booking.id,
          editingId,
          travellerData,
        );
        setTravellers((current) => current.map((item) => (
          item.id === editingId ? traveller : item
        )));
        setFeedback("Traveller details updated.");
      }

      setEditingId(null);
      setIsFormOpen(false);
      setForm(emptyForm);
    } catch (requestError) {
      setFormError(getErrorMessage(requestError));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="traveller-management">
      <div className="traveller-management-toggle">
        <p className="traveller-capacity-count" aria-live="polite">
          {isLoading
            ? `Loading traveller count (capacity ${capacity})...`
            : loadError
              ? `Traveller count unavailable (capacity ${capacity})`
              : `${travellers.length} of ${capacity} traveller details`}
        </p>
        <button
          type="button"
          className="traveller-toggle-button"
          aria-expanded={isExpanded}
          aria-controls={panelId}
          onClick={() => setIsExpanded((current) => !current)}
        >
          {isExpanded ? "Hide traveller details" : "Manage traveller details"}
        </button>
      </div>

      {loadError && (
        <div className="traveller-load-error">
          <p role="alert">{loadError}</p>
          <button
            type="button"
            className="traveller-retry-button"
            onClick={() => setRetryCount((current) => current + 1)}
          >
            Retry
          </button>
        </div>
      )}

      <section
        id={panelId}
        className="traveller-details-panel"
        hidden={!isExpanded}
        aria-label={`Traveller details for booking ${booking.bookingReference}`}
      >
        {isLoading ? (
          <p className="traveller-panel-state" role="status">
            Loading traveller details...
          </p>
        ) : loadError ? null : (
          <>
            <h3>Traveller details</h3>
            {travellers.length === 0 ? (
              <p className="traveller-panel-state">
                No traveller details have been added to this booking.
              </p>
            ) : (
              <div className="traveller-list">
                {travellers.map((traveller) => (
                  <article className="traveller-card" key={traveller.id}>
                    <dl className="traveller-facts">
                      <div>
                        <dt>Name</dt>
                        <dd>{traveller.fullName}</dd>
                      </div>
                      <div>
                        <dt>Date of birth</dt>
                        <dd>{formatDate(traveller.dateOfBirth)}</dd>
                      </div>
                      <div>
                        <dt>Gender</dt>
                        <dd>{formatGender(traveller.gender)}</dd>
                      </div>
                      <div>
                        <dt>Passport number</dt>
                        <dd>{traveller.passportNumber || "Not provided"}</dd>
                      </div>
                    </dl>
                    {canManage && (
                      <button
                        type="button"
                        className="traveller-edit-button"
                        onClick={() => startEditing(traveller)}
                      >
                        Edit {traveller.fullName}
                      </button>
                    )}
                  </article>
                ))}
              </div>
            )}

            {feedback && (
              <p className="traveller-feedback" role="status">{feedback}</p>
            )}
            {canManage && travellers.length < capacity && !isFormOpen && (
              <button
                type="button"
                className="traveller-add-button"
                onClick={() => {
                  setForm(emptyForm);
                  setFormError("");
                  setFeedback("");
                  setEditingId(null);
                  setIsFormOpen(true);
                }}
              >
                Add traveller
              </button>
            )}
            {travellers.length >= capacity && (
              <p className="traveller-capacity-note">
                This booking has reached its traveller capacity.
              </p>
            )}

            {canManage && isFormOpen && (
              <form
                id={`traveller-form-${booking.id}`}
                className="traveller-form"
                onSubmit={handleSubmit}
              >
                <h4>{editingId === null ? "Add traveller details" : "Edit traveller details"}</h4>
                <label>
                  Full name
                  <input
                    name="fullName"
                    value={form.fullName}
                    onChange={handleChange}
                    maxLength="201"
                    autoComplete="name"
                    required
                  />
                </label>
                <label>
                  Date of birth
                  <input
                    name="dateOfBirth"
                    type="date"
                    max={getTodayDate()}
                    value={form.dateOfBirth}
                    onChange={handleChange}
                    required
                  />
                </label>
                <label>
                  Gender
                  <select
                    name="gender"
                    value={form.gender}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Select gender</option>
                    {genders.map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Passport number (optional)
                  <input
                    name="passportNumber"
                    value={form.passportNumber}
                    onChange={handleChange}
                    maxLength="50"
                    autoComplete="off"
                  />
                </label>
                {formError && (
                  <p className="traveller-form-error" role="alert">{formError}</p>
                )}
                <div className="traveller-form-actions">
                  <button type="submit" disabled={isSaving}>
                    {isSaving
                      ? "Saving..."
                      : editingId === null
                        ? "Save traveller"
                        : "Save changes"}
                  </button>
                  <button
                    type="button"
                    className="traveller-form-cancel"
                    onClick={cancelEditing}
                    disabled={isSaving}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </section>
    </div>
  );
}

export default TravellerManagement;
