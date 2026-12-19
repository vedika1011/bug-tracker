import { useState } from "react";
import { STATUSES, PRIORITIES } from "../constants";
import { getErrorMessage } from "../services/api";

export default function IssueForm({ initial, onSubmit, onCancel, submitLabel }) {
  const [form, setForm] = useState({
    title: initial?.title || "",
    description: initial?.description || "",
    status: initial?.status || "open",
    priority: initial?.priority || "medium",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.title.trim().length < 3) {
      return setError("Title must be at least 3 characters");
    }

    setSaving(true);
    try {
      await onSubmit({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="card form">
      <input
        name="title"
        placeholder="Issue title"
        value={form.title}
        onChange={handleChange}
      />
      <textarea
        name="description"
        placeholder="Describe the problem (optional)"
        value={form.description}
        onChange={handleChange}
        rows={3}
      />
      <select name="priority" value={form.priority} onChange={handleChange}>
        {PRIORITIES.map((p) => (
          <option key={p} value={p}>Priority: {p}</option>
        ))}
      </select>
      <select name="status" value={form.status} onChange={handleChange}>
        {STATUSES.map((s) => (
          <option key={s} value={s}>Status: {s}</option>
        ))}
      </select>
      <div className="actions">
        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : submitLabel}
        </button>
        <button type="button" className="secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
      {error && <p className="error">{error}</p>}
    </form>
  );
}