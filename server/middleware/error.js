export function notFound(req, res) {
  res.status(404).json({ message: `Not found: ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err.name === "ValidationError") {
    const errors = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    return res.status(400).json({ message: Object.values(errors)[0], errors });
  }
  if (err.code === 11000) {
    return res.status(409).json({ message: "An account with that email already exists.", errors: { email: "Email already registered." } });
  }
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid id." });
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || "Server error" });
}
