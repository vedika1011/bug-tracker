import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  getProject,
  getIssues,
  getIssueStats,
  createIssue,
  updateIssue,
  deleteIssue,
  getErrorMessage,
} from "../services/api";
import { STATUSES, PRIORITIES } from "../constants";
import IssueForm from "../components/IssueForm";

export default function ProjectDetailPage() {
  const { id } = useParams();

  const [project, setProject] = useState(null);
  const [issues, setIssues] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  // Wait 300ms after the user stops typing before searching
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Load the project itself (name for the heading)
  useEffect(() => {
    const loadProject = async () => {
      try {
        const { data } = await getProject(id);
        setProject(data);
        setLoading(false);
      } catch (err) {
        setError(getErrorMessage(err));
        setLoading(false);
      }
    };
    loadProject();
  }, [id]);

  // Load issues + stats whenever the filters change
  const loadIssues = useCallback(async () => {
    try {
      setError("");
      const params = { project: id };
      if (status) params.status = status;
      if (priority) params.priority = priority;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const [issuesRes, statsRes] = await Promise.all([
        getIssues(params),
        getIssueStats({ project: id }),
      ]);
      setIssues(issuesRes.data);
      setStats(statsRes.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id, status, priority, debouncedSearch]);

  useEffect(() => {
    loadIssues();
  }, [loadIssues]);

  const handleCreate = async (data) => {
    await createIssue({ ...data, project: id });
    setShowForm(false);
    await loadIssues();
  };

  const handleUpdate = async (data) => {
    await updateIssue(editingId, data);
    setEditingId(null);
    await loadIssues();
  };

  const handleStatusChange = async (issueId, newStatus) => {
    try {
      await updateIssue(issueId, { status: newStatus });
      await loadIssues();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDelete = async (issueId) => {
    if (!window.confirm("Delete this issue?")) return;
    try {
      await deleteIssue(issueId);
      await loadIssues();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const filtersActive = status || priority || debouncedSearch.trim();

  return (
    <main>
      <Link to="/">← All projects</Link>
      <h1>{project ? project.name : "Project"}</h1>
      {project?.description && <p className="muted">{project.description}</p>}

      {stats && (
        <div className="stats">
          {STATUSES.map((s) => (
            <div key={s} className="card stat">
              <strong>{stats[s]}</strong>
              <span>{s}</span>
            </div>
          ))}
        </div>
      )}

      <div className="toolbar">
        <input
          placeholder="Search by title..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <button onClick={() => { setShowForm(!showForm); setEditingId(null); }}>
          {showForm ? "Close form" : "+ New issue"}
        </button>
      </div>

      {showForm && (
        <IssueForm
          onSubmit={handleCreate}
          onCancel={() => setShowForm(false)}
          submitLabel="Create issue"
        />
      )}

      {loading && <p>Loading...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && issues.length === 0 && (
        <p>{filtersActive ? "No issues match your filters." : "No issues yet. Create the first one."}</p>
      )}

      <ul className="list">
        {issues.map((issue) =>
          editingId === issue._id ? (
            <li key={issue._id}>
              <IssueForm
                initial={issue}
                onSubmit={handleUpdate}
                onCancel={() => setEditingId(null)}
                submitLabel="Save changes"
              />
            </li>
          ) : (
            <li key={issue._id} className="card">
              <div className="row">
                <strong>{issue.title}</strong>
                <span className={`badge priority-${issue.priority}`}>{issue.priority}</span>
              </div>
              {issue.description && <p className="muted">{issue.description}</p>}
              <div className="row">
                <select
                  value={issue.status}
                  onChange={(e) => handleStatusChange(issue._id, e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <div className="actions">
                  <button className="secondary" onClick={() => { setEditingId(issue._id); setShowForm(false); }}>
                    Edit
                  </button>
                  <button className="danger" onClick={() => handleDelete(issue._id)}>
                    Delete
                  </button>
                </div>
              </div>
            </li>
          )
        )}
      </ul>
    </main>
  );
}