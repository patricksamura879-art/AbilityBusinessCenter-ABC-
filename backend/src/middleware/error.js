export function notFound(req, res) {
  res.status(404).json({ error: "Route not found." });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  console.error("Request failed.", {
    method: req.method,
    path: req.path,
    name: error.name,
    code: error.code
  });
  if (error.name === "MulterError" || error.message === "Only JPG, PNG, and WebP images are allowed." ||
      error.message === "The uploaded file is not a valid JPG, PNG, or WebP image.") {
    return res.status(400).json({ error: error.message });
  }
  if (error.code === "23505") return res.status(409).json({ error: "A record with those details already exists." });
  if (error.code === "23503") return res.status(400).json({ error: "A related record could not be found." });
  if (error.code === "23514") return res.status(400).json({ error: "A value violates a business rule." });
  res.status(error.status || 500).json({ error: error.expose ? error.message : "Internal server error." });
}
