import { useEffect, useState } from "react";
import { getUserProfile, updateUserProfile } from "../services/userService";
import "../styles/UserProfile.css";

function UserProfile() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await getUserProfile();
        setProfile(data);
        setForm({
          firstName: data.firstName || "",
          lastName: data.lastName || "",
          phone: data.phone || "",
        });
      } catch (err) {
        setError(err.response?.data?.message || "Unable to load your profile.");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError("First name and last name are required.");
      return;
    }

    try {
      setSaving(true);
      const updated = await updateUserProfile({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        phone: form.phone.trim() || null,
      });
      setProfile(updated);
      setForm({
        firstName: updated.firstName || "",
        lastName: updated.lastName || "",
        phone: updated.phone || "",
      });
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update your profile.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="profile-message">Loading profile...</p>;
  if (!profile) return <p className="profile-error">{error}</p>;

  return (
    <main className="user-profile">
      <section className="profile-card">
        <header className="profile-header">
          <h1>My Profile</h1>
          <p>View and update your personal information.</p>
        </header>

        {error && <p className="profile-error" role="alert">{error}</p>}
        {success && <p className="profile-success" role="status">{success}</p>}

        <form onSubmit={handleSubmit}>
          <div className="profile-field">
            <label htmlFor="firstName">First name</label>
            <input id="firstName" name="firstName" value={form.firstName}
              onChange={handleChange} maxLength={100} required />
          </div>

          <div className="profile-field">
            <label htmlFor="lastName">Last name</label>
            <input id="lastName" name="lastName" value={form.lastName}
              onChange={handleChange} maxLength={100} required />
          </div>

          <div className="profile-field">
            <label htmlFor="email">Email</label>
            <input id="email" value={profile.email || ""} readOnly />
          </div>

          <div className="profile-field">
            <label htmlFor="phone">Phone</label>
            <input id="phone" name="phone" value={form.phone}
              onChange={handleChange} maxLength={20} />
          </div>

          <div className="profile-field">
            <label htmlFor="role">Role</label>
            <input id="role" value={profile.role || ""} readOnly />
          </div>

          <button type="submit" disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </section>
    </main>
  );
}

export default UserProfile;
