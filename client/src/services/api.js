import axios from "axios";

const api = axios.create({ baseURL: "/api" });

// Turns any API error into a readable message for the UI
export const getErrorMessage = (error) => {
  const data = error.response?.data;
  if (data?.errors?.length) return data.errors.join(", ");
  if (data?.message) return data.message;
  return "Could not reach the server. Is the backend running?";
};

export const getProjects = () => api.get("/projects");
export const createProject = (data) => api.post("/projects", data);
export const deleteProject = (id) => api.delete(`/projects/${id}`);