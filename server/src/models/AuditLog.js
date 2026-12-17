import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  actorEmail: String,
  action: { type: String, required: true, index: true },
  target: String,
  meta: Object,
  ip: String,
  ua: String,
}, { timestamps: { createdAt: true, updatedAt: false } });

schema.index({ createdAt: -1 });

export const AuditLog = mongoose.model('AuditLog', schema);
