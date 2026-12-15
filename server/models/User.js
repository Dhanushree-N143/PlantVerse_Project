import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true,
             match: [/^\S+@\S+\.\S+$/, "Enter a valid email address."] },
    phone: { type: String, trim: true, match: [/^[0-9+ ]{7,15}$/, "Use digits only, 7–15 characters."] },
    password: { type: String, required: true, minlength: 6, select: false },
    plantParentSince: { type: Date },
    favorites: [{ type: String }], // plant slugs
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.methods.toPublic = function () {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    phone: this.phone,
    plantParentSince: this.plantParentSince,
    favorites: this.favorites,
    createdAt: this.createdAt,
  };
};

export default mongoose.model("User", userSchema);
