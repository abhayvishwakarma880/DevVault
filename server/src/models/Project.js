import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, trim: true, maxlength: 300, default: '' },
  wrappedKey: { type: String, required: true },          // data key, encrypted with master key
  envs: [{
    _id: false,
    name: { type: String, required: true },              // development, production...
    cipher: { type: String, required: true },            // whole .env text, AES-256-GCM
    updatedAt: { type: Date, default: Date.now },
  }],
}, { timestamps: true });

schema.index({ owner: 1, name: 1 }, { unique: true });

export const Project = mongoose.model('Project', schema);
