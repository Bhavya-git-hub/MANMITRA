import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { customAlphabet } from 'nanoid';

// Human-friendly anonymous handle, e.g. "Mitra-7F3KQ2". Keeps students unlinkable
// in the forum + counsellor views while still being a stable pseudonym.
const anonSuffix = customAlphabet('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 6);

export const ROLES = ['student', 'counsellor', 'admin'];

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'student', index: true },

    // Pseudonymous identity used everywhere student data is shown to staff.
    anonId: { type: String, unique: true, default: () => `Mitra-${anonSuffix()}` },
    displayName: { type: String, trim: true, maxlength: 60 },

    language: { type: String, default: 'en' }, // en | hi | <regional>
    consentAcceptedAt: { type: Date }, // privacy/terms consent timestamp
    disabled: { type: Boolean, default: false },

    // Counsellor-only profile fields (ignored for students/admins).
    counsellor: {
      specialties: [{ type: String }],
      bio: { type: String, maxlength: 500 },
      languages: [{ type: String }],
    },
  },
  { timestamps: true },
);

userSchema.methods.setPassword = async function setPassword(plain) {
  this.passwordHash = await bcrypt.hash(plain, 12);
};

userSchema.methods.verifyPassword = function verifyPassword(plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

// Never leak the hash, even if someone forgets to deselect it.
userSchema.methods.toJSON = function toJSON() {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.__v;
  return obj;
};

export const User = mongoose.model('User', userSchema);
