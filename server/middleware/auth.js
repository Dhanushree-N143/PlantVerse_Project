import jwt from "jsonwebtoken";
import User from "../models/User.js";

async function resolveUser(req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return null;
  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    return await User.findById(id);
  } catch {
    return null;
  }
}

/** Rejects the request with 401 unless a valid token is sent. */
export async function protect(req, res, next) {
  const user = await resolveUser(req);
  if (!user) return res.status(401).json({ message: "Please log in to continue." });
  req.user = user;
  next();
}

/** Attaches req.user when a valid token is sent, but lets guests through. */
export async function optionalAuth(req, _res, next) {
  req.user = await resolveUser(req);
  next();
}

export function signToken(user) {
  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}
