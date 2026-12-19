import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatDate } from "../utils";
import {
  getProjects,
  createProject,
  deleteProject,
  getErrorMessage,
} from "../services/api";

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState({ name: "", description: "" });

  const loadProjects = async () => {
    try {
      setError("");
      const { data } = await getProjects();
      setProjects(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    // Frontend validation (the backend validates too)
    const name = form.name.trim();
    if (name.length < 3) {
      return setFormError("Project name must be at least 3 characters");
    }

    try {
      await createProject({ name, description: form.description.trim() });
      setForm({ name: "", description: "" });
      loadProjects();
    } catch (err) {
      setFormError(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this project and all its issues?")) return;
    try {
      await deleteProject(id);
      loadProjects();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
  <main>
    <h1>Projects</h1>
    <p className="lede">Open a project to see its issues, or add a new one.</p>

    <form onSubmit={handleSubmit} className="card form">
      <input
        name="name"
        aria-label="Project name"
        placeholder="Project name"
        value={form.name}
        onChange={handleChange}
      />
      <input
        name="description"
        aria-label="Project description"
        placeholder="What is it for? (optional)"
        value={form.description}
        onChange={handleChange}
      />
      <button type="submit">Add project</button>
      {formError && <p className="error" role="alert">{formError}</p>}
    </form>

    {loading && <p className="muted">Loading projects...</p>}
    {error && <p className="error" role="alert">{error}</p>}
    {!loading && !error && projects.length === 0 && (
      <div className="empty">
        <p>No projects yet. Add your first one above to start tracking issues.</p>
      </div>
    )}

    {projects.length > 0 && (
      <ul className="rows sheet">
        {projects.map((p) => (
          <li key={p._id} className="row-item">
            <div className="row-main">
              <Link to={`/projects/${p._id}`} className="row-title">
                {p.name}
              </Link>
              <p className="muted">{p.description || "No description"}</p>
            </div>
            <div className="row-side">
              <span className="date">Created {formatDate(p.createdAt)}</span>
              <button className="link-danger" onClick={() => handleDelete(p._id)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    )}
  </main>
);
}