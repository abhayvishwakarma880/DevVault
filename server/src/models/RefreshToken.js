import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  family: { type: String, required: true, index: true },
  tokenHash: { type: String, required: true, unique: true },
  revoked: { type: Boolean, default: false },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
  ip: String,
  ua: String,
}, { timestamps: true });

export const RefreshToken = mongoose.model('RefreshToken', schema);
