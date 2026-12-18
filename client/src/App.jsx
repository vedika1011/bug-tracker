import { Routes, Route, Link } from "react-router-dom";
import ProjectsPage from "./pages/ProjectsPage";

export default function App() {
  return (
    <div className="container">
      <header>
        <Link to="/" className="logo">BugTrack</Link>
      </header>
      <Routes>
        <Route path="/" element={<ProjectsPage />} />
      </Routes>
    </div>
  );
}