const notFound = (req, res) => {
  res.status(404).json({ message: `Route not found: ${req.originalUrl}` });
};

const errorHandler = (err, req, res, next) => {
  // Validation failed (e.g. required field missing)
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: "Validation failed", errors: messages });
  }

  // Invalid MongoDB id, e.g. /api/projects/abc
  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid ID format" });
  }

  // Duplicate value on a unique field
  if (err.code === 11000) {
    return res.status(409).json({ message: "A record with that value already exists" });
  }

  console.error(err);
  res.status(err.statusCode || 500).json({ message: err.message || "Server error" });
};

module.exports = { notFound, errorHandler };