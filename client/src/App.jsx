import { Routes, Route, Link } from "react-router-dom";
import ProjectsPage from "./pages/ProjectsPage";
import ProjectDetailPage from "./pages/ProjectDetailPage";

export default function App() {
  return (
    <>
      <header className="topbar">
        <div className="wrap">
          <Link to="/" className="logo">
            <span className="logo-dot" aria-hidden="true" />
            BugTrack
          </Link>
        </div>
      </header>
      <div className="wrap page">
        <Routes>
          <Route path="/" element={<ProjectsPage />} />
          <Route path="/projects/:id" element={<ProjectDetailPage />} />
          <Route
            path="*"
            element={
              <main>
                <h1>Page not found</h1>
                <p className="lede">
                  That address doesn't exist. <Link to="/">Back to projects</Link>
                </p>
              </main>
            }
          />
        </Routes>
      </div>
    </>
  );
}