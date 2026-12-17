import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['developer', 'superadmin'], default: 'developer' },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'suspended'], default: 'pending' },
  failedLogins: { type: Number, default: 0 },
  lockUntil: Date,
  lastLoginAt: Date,
  twoFA: {
    enabled: { type: Boolean, default: false },
    secretEnc: String,
    pendingSecretEnc: String,
  },
}, { timestamps: true });

schema.methods.toPublic = function () {
  return {
    id: this.id, name: this.name, email: this.email, role: this.role, status: this.status,
    twoFA: this.twoFA.enabled, lastLoginAt: this.lastLoginAt, createdAt: this.createdAt,
  };
};

export const User = mongoose.model('User', schema);
