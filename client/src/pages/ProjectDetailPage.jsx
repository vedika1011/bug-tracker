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
import { STATUSES, PRIORITIES, STATUS_LABELS } from "../constants";
import { formatDate } from "../utils";
import Priority from "../components/Priority";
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
  const total = stats ? STATUSES.reduce((sum, s) => sum + stats[s], 0) : 0;

  const clearFilters = () => {
  setStatus("");
  setPriority("");
  setSearch("");
  setDebouncedSearch("");
};

  return (
  <main>
    <nav className="crumbs" aria-label="Breadcrumb">
      <Link to="/">Projects</Link>
      <span aria-hidden="true">/</span>
      <span>{project ? project.name : "..."}</span>
    </nav>
    <h1>{project ? project.name : "Project"}</h1>
    {project?.description && <p className="lede">{project.description}</p>}

    {stats && (
      <section className="progress" aria-label="Issues by status">
        <div
          className="bar"
          role="img"
          aria-label={`${total} issues: ${STATUSES.map((s) => `${stats[s]} ${s}`).join(", ")}`}
        >
          {STATUSES.map(
            (s) =>
              stats[s] > 0 && (
                <span key={s} className={`seg seg-${s}`} style={{ flexGrow: stats[s] }} />
              )
          )}
        </div>
        <div className="legend">
          {STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              className="chip"
              aria-pressed={status === s}
              onClick={() => setStatus(status === s ? "" : s)}
            >
              <span className={`dot dot-${s}`} aria-hidden="true" />
              {STATUS_LABELS[s]}
              <strong>{stats[s]}</strong>
            </button>
          ))}
        </div>
      </section>
    )}

    <div className="toolbar">
      <input
        type="search"
        aria-label="Search issues by title"
        placeholder="Search issues"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <select
        aria-label="Filter by priority"
        value={priority}
        onChange={(e) => setPriority(e.target.value)}
      >
        <option value="">All priorities</option>
        {PRIORITIES.map((p) => (
          <option key={p} value={p}>{p}</option>
        ))}
      </select>
      {filtersActive && (
        <button type="button" className="link" onClick={clearFilters}>
          Clear filters
        </button>
      )}
      <button
        onClick={() => {
          setShowForm(!showForm);
          setEditingId(null);
        }}
      >
        {showForm ? "Close" : "New issue"}
      </button>
    </div>

    {showForm && (
      <IssueForm
        onSubmit={handleCreate}
        onCancel={() => setShowForm(false)}
        submitLabel="Create issue"
      />
    )}

    {loading && <p className="muted">Loading issues...</p>}
    {error && <p className="error" role="alert">{error}</p>}
    {!loading && !error && issues.length === 0 && (
      <div className="empty">
        {filtersActive ? (
          <>
            <p>No issues match these filters.</p>
            <button className="secondary" onClick={clearFilters}>Clear filters</button>
          </>
        ) : (
          <p>No issues yet. Use New issue to add the first one.</p>
        )}
      </div>
    )}

    {issues.length > 0 && (
      <ul className="rows sheet">
        {issues.map((issue) =>
          editingId === issue._id ? (
            <li key={issue._id} className="row-edit">
              <IssueForm
                initial={issue}
                onSubmit={handleUpdate}
                onCancel={() => setEditingId(null)}
                submitLabel="Save changes"
              />
            </li>
          ) : (
            <li key={issue._id} className="row-item">
              <div className="row-main">
                <div className="issue-title">
                  <span
                    className={`dot dot-${issue.status}`}
                    title={STATUS_LABELS[issue.status]}
                    aria-hidden="true"
                  />
                  <strong>{issue.title}</strong>
                </div>
                {issue.description && <p className="muted clamp">{issue.description}</p>}
                <p className="meta">Opened {formatDate(issue.createdAt)}</p>
              </div>
              <div className="row-side issue-side">
                <Priority level={issue.priority} />
                <select
                  aria-label={`Status of ${issue.title}`}
                  value={issue.status}
                  onChange={(e) => handleStatusChange(issue._id, e.target.value)}
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                  ))}
                </select>
                <div className="row-actions">
                  <button
                    className="link"
                    onClick={() => {
                      setEditingId(issue._id);
                      setShowForm(false);
                    }}
                  >
                    Edit
                  </button>
                  <button className="link-danger" onClick={() => handleDelete(issue._id)}>
                    Delete
                  </button>
                </div>
              </div>
            </li>
          )
        )}
      </ul>
    )}
  </main>
);
}