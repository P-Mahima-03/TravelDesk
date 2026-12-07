import { useEffect, useState } from "react";
import {
  createItineraryEntry,
  deleteItineraryEntry,
  getItineraryEntries,
  updateItineraryEntry,
} from "../services/itineraryService";
import { getPackage } from "../services/packageService";
import "../styles/Itinerary.css";

const emptyForm = {
  dayNumber: "1",
  scheduledDate: "",
  activityTitle: "",
  description: "",
  location: "",
  startTime: "",
  endTime: "",
};

function getErrorMessage(error) {
  const serverMessage = error?.response?.data?.message;
  if (typeof serverMessage === "string" && serverMessage.trim()) {
    return serverMessage.trim();
  }

  return error?.message || "The request could not be completed. Please try again.";
}

function getDateForDay(travelDate, dayNumber) {
  const day = Number(dayNumber);
  if (!travelDate || !Number.isInteger(day) || day < 1) {
    return "";
  }

  const date = new Date(`${travelDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return "";
  }

  date.setUTCDate(date.getUTCDate() + day - 1);
  return date.toISOString().slice(0, 10);
}

function formatDate(value) {
  if (!value) {
    return "Not scheduled";
  }

  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return "Not scheduled";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
  }).format(date);
}

function formatTime(value) {
  return value ? value.slice(0, 5) : "Not scheduled";
}

function sortEntries(entries) {
  return [...entries].sort((first, second) => (
    first.dayNumber - second.dayNumber
    || (first.startTime ?? "").localeCompare(second.startTime ?? "")
    || first.id - second.id
  ));
}

function groupEntriesByDay(entries) {
  const groups = new Map();
  entries.forEach((entry) => {
    if (!groups.has(entry.dayNumber)) {
      groups.set(entry.dayNumber, []);
    }
    groups.get(entry.dayNumber).push(entry);
  });

  return [...groups.entries()]
    .sort(([firstDay], [secondDay]) => firstDay - secondDay);
}

function createForm(entry, travelDate) {
  if (entry) {
    return {
      dayNumber: String(entry.dayNumber),
      scheduledDate: entry.scheduledDate ?? "",
      activityTitle: entry.activityTitle ?? "",
      description: entry.description ?? "",
      location: entry.location ?? "",
      startTime: entry.startTime?.slice(0, 5) ?? "",
      endTime: entry.endTime?.slice(0, 5) ?? "",
    };
  }

  return {
    ...emptyForm,
    scheduledDate: getDateForDay(travelDate, 1),
  };
}

function ItineraryManagement({ booking, canManage }) {
  const [entries, setEntries] = useState([]);
  const [packageDuration, setPackageDuration] = useState(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [durationError, setDurationError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const panelId = `booking-itinerary-${booking.id}`;
  const dayGroups = groupEntriesByDay(entries);

  useEffect(() => {
    if (!isExpanded) {
      return undefined;
    }

    let isCurrent = true;

    async function loadItinerary() {
      setIsLoading(true);
      setLoadError("");
      setDurationError("");

      const [itineraryResult, packageResult] = await Promise.allSettled([
        getItineraryEntries(booking.id),
        getPackage(booking.packageId),
      ]);

      if (!isCurrent) {
        return;
      }

      if (itineraryResult.status === "fulfilled") {
        setEntries(sortEntries(itineraryResult.value));
      } else {
        setLoadError(getErrorMessage(itineraryResult.reason));
      }

      if (packageResult.status === "fulfilled") {
        const durationDays = packageResult.value.durationDays;
        if (Number.isInteger(durationDays) && durationDays > 0) {
          setPackageDuration(durationDays);
        } else {
          setDurationError("The package duration is unavailable.");
        }
      } else {
        setDurationError(getErrorMessage(packageResult.reason));
      }

      setIsLoading(false);
    }

    loadItinerary();

    return () => {
      isCurrent = false;
    };
  }, [booking.id, booking.packageId, isExpanded, retryCount]);

  function retryLoading() {
    setRetryCount((current) => current + 1);
  }

  function openCreateForm() {
    setForm(createForm(null, booking.travelDate));
    setEditingId(null);
    setFormError("");
    setActionError("");
    setFeedback("");
    setIsFormOpen(true);
  }

  function openEditForm(entry) {
    setForm(createForm(entry, booking.travelDate));
    setEditingId(entry.id);
    setFormError("");
    setActionError("");
    setFeedback("");
    setIsFormOpen(true);
  }

  function closeForm() {
    setIsFormOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => (
      name === "dayNumber"
        ? {
          ...current,
          dayNumber: value,
          scheduledDate: getDateForDay(booking.travelDate, value),
        }
        : { ...current, [name]: value }
    ));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError("");
    setActionError("");
    setFeedback("");

    const dayNumber = Number(form.dayNumber);
    if (!Number.isInteger(dayNumber) || dayNumber < 1) {
      setFormError("Day number must be a positive whole number.");
      return;
    }
    if (packageDuration !== null && dayNumber > packageDuration) {
      setFormError(`Day number must be between 1 and ${packageDuration}.`);
      return;
    }
    if (!form.activityTitle.trim()) {
      setFormError("Activity title is required.");
      return;
    }
    const expectedDate = getDateForDay(booking.travelDate, dayNumber);
    if (!form.scheduledDate || form.scheduledDate !== expectedDate) {
      setFormError("Scheduled date must match the selected itinerary day.");
      return;
    }
    if (Boolean(form.startTime) !== Boolean(form.endTime)) {
      setFormError("Provide both a start time and end time.");
      return;
    }
    if (form.startTime && form.endTime <= form.startTime) {
      setFormError("End time must be later than start time.");
      return;
    }

    const entryData = {
      dayNumber,
      activityTitle: form.activityTitle.trim(),
      description: form.description.trim() || null,
      location: form.location.trim() || null,
      scheduledDate: form.scheduledDate,
      startTime: form.startTime || null,
      endTime: form.endTime || null,
    };

    setIsSaving(true);
    try {
      if (editingId === null) {
        const entry = await createItineraryEntry(booking.id, entryData);
        setEntries((current) => sortEntries([...current, entry]));
        setFeedback("Itinerary entry added.");
      } else {
        const entry = await updateItineraryEntry(
          booking.id,
          editingId,
          entryData,
        );
        setEntries((current) => sortEntries(current.map((item) => (
          item.id === editingId ? entry : item
        ))));
        setFeedback("Itinerary entry updated.");
      }
      closeForm();
    } catch (requestError) {
      setFormError(getErrorMessage(requestError));
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(entry) {
    setActionError("");
    setFeedback("");
    setDeletingId(entry.id);

    try {
      await deleteItineraryEntry(booking.id, entry.id);
      setEntries((current) => current.filter((item) => item.id !== entry.id));
      setFeedback("Itinerary entry deleted.");
    } catch (requestError) {
      setActionError(getErrorMessage(requestError));
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="itinerary-management">
      <button
        type="button"
        className="itinerary-toggle-button"
        aria-expanded={isExpanded}
        aria-controls={panelId}
        onClick={() => setIsExpanded((current) => !current)}
      >
        {isExpanded ? "Hide itinerary" : "Manage itinerary"}
      </button>

      <section
        id={panelId}
        className="itinerary-panel"
        hidden={!isExpanded}
        aria-label={`Itinerary for booking ${booking.bookingReference}`}
      >
        {isLoading ? (
          <p className="itinerary-state" role="status">Loading itinerary...</p>
        ) : (
          <>
            <div className="itinerary-overview">
              <p>
                <strong>Package duration:</strong>{" "}
                {packageDuration === null
                  ? "Unavailable"
                  : `${packageDuration} ${packageDuration === 1 ? "day" : "days"}`}
              </p>
              <p>
                <strong>Valid itinerary days:</strong>{" "}
                {packageDuration === null
                  ? "Unable to verify package duration"
                  : `1 to ${packageDuration}`}
              </p>
              {durationError && (
                <div className="itinerary-duration-error">
                  <p role="alert">
                    Package duration could not be loaded: {durationError}. The
                    server will still validate itinerary entries.
                  </p>
                  <button
                    type="button"
                    className="itinerary-retry-button"
                    onClick={retryLoading}
                  >
                    Retry duration
                  </button>
                </div>
              )}
            </div>

            {loadError && (
              <div className="itinerary-load-error">
                <p role="alert">{loadError}</p>
                <button
                  type="button"
                  className="itinerary-retry-button"
                  onClick={retryLoading}
                >
                  Retry itinerary
                </button>
              </div>
            )}

            {actionError && (
              <p className="itinerary-form-error" role="alert">{actionError}</p>
            )}
            {feedback && (
              <p className="itinerary-feedback" role="status">{feedback}</p>
            )}

            {!loadError && entries.length === 0 ? (
              <div className="itinerary-state itinerary-empty-state">
                <p>No itinerary entries have been added to this booking.</p>
              </div>
            ) : (
              entries.length > 0 && (
                <div className="itinerary-days">
                  {dayGroups.map(([dayNumber, dayEntries]) => (
                    <section className="itinerary-day" key={dayNumber}>
                      <h3>
                        Day {dayNumber} - {formatDate(dayEntries[0].scheduledDate)}
                      </h3>
                      <div className="itinerary-entry-list">
                        {dayEntries.map((entry) => (
                          <article className="itinerary-entry" key={entry.id}>
                            <div className="itinerary-entry-content">
                              <h4>{entry.activityTitle}</h4>
                              <p className="itinerary-entry-description">
                                {entry.description || "No description provided."}
                              </p>
                              <dl className="itinerary-entry-facts">
                                <div>
                                  <dt>Location</dt>
                                  <dd>{entry.location || "Not specified"}</dd>
                                </div>
                                <div>
                                  <dt>Scheduled date</dt>
                                  <dd>{formatDate(entry.scheduledDate)}</dd>
                                </div>
                                <div>
                                  <dt>Time</dt>
                                  <dd>
                                    {entry.startTime && entry.endTime
                                      ? `${formatTime(entry.startTime)} - ${formatTime(entry.endTime)}`
                                      : "Not scheduled"}
                                  </dd>
                                </div>
                              </dl>
                            </div>
                            {canManage && (
                              <div className="itinerary-entry-actions">
                                <button
                                  type="button"
                                  className="itinerary-edit-button"
                                  onClick={() => openEditForm(entry)}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="itinerary-delete-button"
                                  disabled={deletingId !== null}
                                  onClick={() => handleDelete(entry)}
                                >
                                  {deletingId === entry.id ? "Deleting..." : "Delete"}
                                </button>
                              </div>
                            )}
                          </article>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              )
            )}

            {canManage && !isFormOpen && (
              <button
                type="button"
                className="itinerary-add-button"
                onClick={openCreateForm}
              >
                Add itinerary entry
              </button>
            )}

            {canManage && isFormOpen && (
              <form className="itinerary-form" onSubmit={handleSubmit}>
                <h3>{editingId === null ? "Add itinerary entry" : "Edit itinerary entry"}</h3>
                <label>
                  Day number (1 to {packageDuration ?? "package duration"})
                  <input
                    name="dayNumber"
                    type="number"
                    min="1"
                    max={packageDuration ?? undefined}
                    step="1"
                    value={form.dayNumber}
                    onChange={handleChange}
                    required
                  />
                </label>
                <label>
                  Scheduled date
                  <input
                    name="scheduledDate"
                    type="date"
                    min={booking.travelDate}
                    max={packageDuration
                      ? getDateForDay(booking.travelDate, packageDuration)
                      : undefined}
                    value={form.scheduledDate}
                    onChange={handleChange}
                    required
                  />
                </label>
                <label>
                  Activity title
                  <input
                    name="activityTitle"
                    value={form.activityTitle}
                    onChange={handleChange}
                    maxLength="200"
                    required
                  />
                </label>
                <label>
                  Location (optional)
                  <input
                    name="location"
                    value={form.location}
                    onChange={handleChange}
                    maxLength="200"
                  />
                </label>
                <label className="itinerary-form-description">
                  Description (optional)
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleChange}
                    maxLength="5000"
                    rows="3"
                  />
                </label>
                <label>
                  Start time (optional)
                  <input
                    name="startTime"
                    type="time"
                    value={form.startTime}
                    onChange={handleChange}
                  />
                </label>
                <label>
                  End time (optional)
                  <input
                    name="endTime"
                    type="time"
                    value={form.endTime}
                    onChange={handleChange}
                  />
                </label>
                {formError && (
                  <p className="itinerary-form-error" role="alert">{formError}</p>
                )}
                <div className="itinerary-form-actions">
                  <button type="submit" disabled={isSaving}>
                    {isSaving
                      ? "Saving..."
                      : editingId === null
                        ? "Save entry"
                        : "Save changes"}
                  </button>
                  <button
                    type="button"
                    className="itinerary-form-cancel"
                    onClick={closeForm}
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

export default ItineraryManagement;
