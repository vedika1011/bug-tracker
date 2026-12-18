const Project = require("../models/Project");
const Issue = require("../models/Issue");

// GET /api/projects
const getProjects = async (req, res) => {
  const projects = await Project.find().sort({ createdAt: -1 });
  res.json(projects);
};

// GET /api/projects/:id
const getProject = async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) return res.status(404).json({ message: "Project not found" });
  res.json(project);
};

// POST /api/projects
const createProject = async (req, res) => {
  const { name, description } = req.body;
  const project = await Project.create({ name, description });
  res.status(201).json(project);
};

// PUT /api/projects/:id
const updateProject = async (req, res) => {
  const { name, description } = req.body;
  const project = await Project.findByIdAndUpdate(
    req.params.id,
    { name, description },
    { new: true, runValidators: true }
  );
  if (!project) return res.status(404).json({ message: "Project not found" });
  res.json(project);
};

// DELETE /api/projects/:id
const deleteProject = async (req, res) => {
  const project = await Project.findByIdAndDelete(req.params.id);
  if (!project) return res.status(404).json({ message: "Project not found" });
  await Issue.deleteMany({ project: project._id }); // remove its issues too
  res.json({ message: "Project and its issues deleted" });
};

module.exports = { getProjects, getProject, createProject, updateProject, deleteProject };