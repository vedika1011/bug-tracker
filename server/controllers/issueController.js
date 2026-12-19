const mongoose = require("mongoose");
const Issue = require("../models/Issue");
const Project = require("../models/Project");

// Makes user search text safe to use inside a regex
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/issues?project=ID&status=open&priority=high&search=login
const getIssues = async (req, res) => {
  const { project, status, priority, search } = req.query;
  const filter = {};

  // Allowed values come from the schema, so they are never repeated by hand
  const validStatuses = Issue.schema.path("status").enumValues;
  const validPriorities = Issue.schema.path("priority").enumValues;

  if (project) {
    if (!mongoose.isValidObjectId(project)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    filter.project = project;
  }
  if (status) {
    if (!validStatuses.includes(status)) {
      return res
        .status(400)
        .json({ message: `Invalid status. Use one of: ${validStatuses.join(", ")}` });
    }
    filter.status = status;
  }
  if (priority) {
    if (!validPriorities.includes(priority)) {
      return res
        .status(400)
        .json({ message: `Invalid priority. Use one of: ${validPriorities.join(", ")}` });
    }
    filter.priority = priority;
  }
  if (search) filter.title = { $regex: escapeRegex(search), $options: "i" };

  const issues = await Issue.find(filter)
    .populate("project", "name")
    .sort({ createdAt: -1 });

  res.json(issues);
};

// GET /api/issues/stats?project=ID
const getIssueStats = async (req, res) => {
  const { project } = req.query;
  const match = {};

  if (project) {
    if (!mongoose.isValidObjectId(project)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }
    match.project = new mongoose.Types.ObjectId(project);
  }

  const results = await Issue.aggregate([
    { $match: match },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);

  // Start every status at 0 so the frontend always gets all four
  const stats = { open: 0, "in-progress": 0, resolved: 0, closed: 0 };
  results.forEach((r) => (stats[r._id] = r.count));

  res.json(stats);
};

// GET /api/issues/:id
const getIssue = async (req, res) => {
  const issue = await Issue.findById(req.params.id).populate("project", "name");
  if (!issue) return res.status(404).json({ message: "Issue not found" });
  res.json(issue);
};

// POST /api/issues
const createIssue = async (req, res) => {
  const { title, description, status, priority, project } = req.body;

  const projectExists = await Project.findById(project);
  if (!projectExists) {
    return res.status(404).json({ message: "Project not found" });
  }

  const issue = await Issue.create({ title, description, status, priority, project });
  res.status(201).json(issue);
};

// PUT /api/issues/:id
const updateIssue = async (req, res) => {
  // Only allow these fields to change (an issue can't be moved to another project)
  const allowed = ["title", "description", "status", "priority"];
  const updates = {};
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  const issue = await Issue.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!issue) return res.status(404).json({ message: "Issue not found" });
  res.json(issue);
};

// DELETE /api/issues/:id
const deleteIssue = async (req, res) => {
  const issue = await Issue.findByIdAndDelete(req.params.id);
  if (!issue) return res.status(404).json({ message: "Issue not found" });
  res.json({ message: "Issue deleted" });
};

module.exports = {
  getIssues,
  getIssueStats,
  getIssue,
  createIssue,
  updateIssue,
  deleteIssue,
};