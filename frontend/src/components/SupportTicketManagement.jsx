import { useEffect, useState } from "react";
import { getCurrentUser } from "../services/packageService";
import {
  createSupportTicket,
  getMySupportTickets,
  getAllSupportTickets,
  getSupportTicket,
  addSupportTicketMessage,
  updateSupportTicketStatus,
} from "../services/supportTicketService";
import "../styles/SupportTicketManagement.css";

const STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"];
const PRIORITIES = ["LOW", "MEDIUM", "HIGH"];
const CATEGORIES = ["BOOKING", "PAYMENT", "PACKAGE", "CANCELLATION", "GENERAL"];

function SupportTicketManagement() {
  const [role, setRole] = useState("");
  const [tickets, setTickets] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("GENERAL");
  const [priority, setPriority] = useState("MEDIUM");
  const [message, setMessage] = useState("");

  const isManager = role === "ADMIN" || role === "SUPPORT_STAFF";

  async function loadTickets(currentPage = page) {
    setLoading(true);
    setError("");
    try {
      const params = {
        page: currentPage,
        size: 10,
        ...(statusFilter && { status: statusFilter }),
        ...(priorityFilter && { priority: priorityFilter }),
      };
      const result = isManager
        ? await getAllSupportTickets(params)
        : await getMySupportTickets(params);
      setTickets(result.content);
      setTotalPages(result.totalPages);
      setPage(result.page);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load support tickets.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then((user) => {
        if (active) setRole(user.role || "");
      })
      .catch(() => {
        if (active) setError("Unable to identify your account.");
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (role) loadTickets(0);
  }, [role, statusFilter, priorityFilter]);

  async function openTicket(id) {
    setError("");
    try {
      const result = await getSupportTicket(id);
      setSelected(result.ticket);
      setMessages(result.messages || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load ticket details.");
    }
  }

  async function handleCreate(event) {
    event.preventDefault();
    setError("");
    setFeedback("");
    try {
      const ticket = await createSupportTicket({
        subject, description, category, priority,
      });
      setSubject("");
      setDescription("");
      setFeedback("Support ticket created successfully.");
      await loadTickets(0);
      await openTicket(ticket.id);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create ticket.");
    }
  }

  async function handleMessage(event) {
    event.preventDefault();
    if (!message.trim() || !selected) return;
    try {
      await addSupportTicketMessage(selected.id, message.trim());
      setMessage("");
      await openTicket(selected.id);
      setFeedback("Reply sent successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to send reply.");
    }
  }

  async function handleStatus(status) {
    try {
      await updateSupportTicketStatus(selected.id, status);
      await openTicket(selected.id);
      await loadTickets();
      setFeedback("Ticket status updated.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update status.");
    }
  }

  return (
    <main className="support-page">
      <header className="support-header">
        <div>
          <p className="support-eyebrow">TRAVELDESK SUPPORT</p>
          <h1>{isManager ? "Support Ticket Management" : "My Support Tickets"}</h1>
          <p>Get help with bookings, payments and your travel experience.</p>
        </div>
      </header>

      {error && <div className="support-alert support-error">{error}</div>}
      {feedback && <div className="support-alert support-success">{feedback}</div>}

      {!isManager && (
        <section className="support-panel">
          <h2>Create a Support Ticket</h2>
          <form onSubmit={handleCreate} className="support-form">
            <label>
              Subject
              <input value={subject} onChange={(e) => setSubject(e.target.value)}
                maxLength={150} required />
            </label>
            <label>
              Category
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label>
              Priority
              <select value={priority} onChange={(e) => setPriority(e.target.value)}>
                {PRIORITIES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
            <label className="support-full">
              Description
              <textarea value={description}
                onChange={(e) => setDescription(e.target.value)}
                maxLength={5000} rows={4} required />
            </label>
            <button type="submit">Submit Ticket</button>
          </form>
        </section>
      )}

      <section className="support-panel">
        <div className="support-section-heading">
          <h2>{isManager ? "All Support Tickets" : "Your Tickets"}</h2>
          <div className="support-filters">
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All statuses</option>
              {STATUSES.map((item) => <option key={item}>{item}</option>)}
            </select>
            <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
              <option value="">All priorities</option>
              {PRIORITIES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </div>
        </div>

        {loading ? <p>Loading tickets...</p> :
          tickets.length === 0 ? <p>No support tickets found.</p> : (
            <div className="support-ticket-list">
              {tickets.map((ticket) => (
                <button className="support-ticket-row" key={ticket.id}
                  onClick={() => openTicket(ticket.id)}>
                  <span>
                    <strong>{ticket.subject}</strong>
                    <small>{ticket.ticketReference} · {ticket.category}</small>
                    {isManager && <small>Customer: {ticket.customerName}</small>}
                  </span>
                  <span className="support-ticket-meta">
                    <small className={`support-status status-${ticket.status.toLowerCase()}`}>
                      {ticket.status.replace("_", " ")}
                    </small>
                    <small>{ticket.priority}</small>
                  </span>
                </button>
              ))}
            </div>
          )}

        <div className="support-pagination">
          <button disabled={page <= 0 || loading}
            onClick={() => loadTickets(page - 1)}>Previous</button>
          <span>Page {totalPages ? page + 1 : 0} of {totalPages}</span>
          <button disabled={page + 1 >= totalPages || loading}
            onClick={() => loadTickets(page + 1)}>Next</button>
        </div>
      </section>

      {selected && (
        <section className="support-panel support-detail">
          <div className="support-section-heading">
            <div>
              <p className="support-eyebrow">{selected.ticketReference}</p>
              <h2>{selected.subject}</h2>
            </div>
            <button className="support-secondary" onClick={() => setSelected(null)}>
              Close Details
            </button>
          </div>
          <p>{selected.description}</p>
          <p>Category: {selected.category} · Priority: {selected.priority}</p>
          <p>Status: <strong>{selected.status}</strong></p>

          {isManager && (
            <label className="support-status-control">
              Update Status
              <select value={selected.status} onChange={(e) => handleStatus(e.target.value)}>
                {STATUSES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          )}

          <h3>Conversation</h3>
          <div className="support-messages">
            {messages.length === 0 ? <p>No replies yet.</p> :
              messages.map((item) => (
                <article className="support-message" key={item.id}>
                  <strong>{item.authorName} · {item.authorRole}</strong>
                  <p>{item.message}</p>
                  <small>{new Date(item.createdAt).toLocaleString()}</small>
                </article>
              ))}
          </div>

          <form className="support-reply-form" onSubmit={handleMessage}>
            <textarea value={message} onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your reply..." maxLength={4000} required />
            <button type="submit" disabled={!message.trim()}>Send Reply</button>
          </form>
        </section>
      )}
    </main>
  );
}

export default SupportTicketManagement;
