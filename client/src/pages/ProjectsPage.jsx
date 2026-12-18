import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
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

      <form onSubmit={handleSubmit} className="card form">
        <input
          name="name"
          placeholder="Project name"
          value={form.name}
          onChange={handleChange}
        />
        <input
          name="description"
          placeholder="Short description (optional)"
          value={form.description}
          onChange={handleChange}
        />
        <button type="submit">Add project</button>
        {formError && <p className="error">{formError}</p>}
      </form>

      {loading && <p>Loading...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && projects.length === 0 && (
        <p>No projects yet. Create your first one above.</p>
      )}

      <ul className="list">
        {projects.map((p) => (
          <li key={p._id} className="card row">
            <div>
              <strong>{p.name}</strong>
              <p className="muted">{p.description || "No description"}</p>
            </div>
            <div className="actions">
              <Link to={`/projects/${p._id}`}>Open</Link>
              <button className="danger" onClick={() => handleDelete(p._id)}>
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}