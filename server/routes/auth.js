import { Router } from "express";
import User from "../models/User.js";
import { protect, signToken } from "../middleware/auth.js";

const router = Router();

// POST /api/auth/register
router.post("/register", async (req, res, next) => {
  try {
    const { fullname, name, email, phone, password, confirmPassword, joined } = req.body;
    if (password !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match.", errors: { confirmPassword: "Passwords do not match." } });
    }
    const user = await User.create({
      name: fullname || name,
      email,
      phone: phone || undefined,
      password,
      plantParentSince: joined || undefined,
    });
    res.status(201).json({ token: signToken(user), user: user.toPublic() });
  } catch (err) { next(err); }
});

// POST /api/auth/login
router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: "Email and password are required." });
    const user = await User.findOne({ email: String(email).toLowerCase() }).select("+password");
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Incorrect email or password." });
    }
    res.json({ token: signToken(user), user: user.toPublic() });
  } catch (err) { next(err); }
});

// GET /api/auth/me
router.get("/me", protect, (req, res) => res.json({ user: req.user.toPublic() }));

export default router;
