import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { User } from '../models/User.js';
import { AuditLog } from '../models/AuditLog.js';
import { Project } from '../models/Project.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { requireAuth, requireSuperadmin } from '../middleware/auth.js';
import { ah, audit, HttpError } from '../utils/helpers.js';

const r = Router();
r.use(requireAuth, requireSuperadmin);

// The superadmin manages people, never secrets: there is no route that decrypts another user's env.
r.get('/users', ah(async (req, res) => {
  const { status } = z.object({ status: z.enum(['pending', 'approved', 'rejected', 'suspended']).optional() }).parse(req.query);
  const users = await User.find({ role: 'developer', ...(status && { status }) }).sort({ createdAt: -1 });
  const counts = await Project.aggregate([{ $group: { _id: '$owner', n: { $sum: 1 } } }]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json({ users: users.map((u) => ({ ...u.toPublic(), projects: map[u.id] || 0 })) });
}));

r.patch('/users/:id/status', ah(async (req, res) => {
  const { status } = z.object({ status: z.enum(['approved', 'rejected', 'suspended']) }).parse(req.body);
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'User not found');
  const u = await User.findOne({ _id: req.params.id, role: 'developer' });
  if (!u) throw new HttpError(404, 'User not found');
  u.status = status;
  await u.save();
  if (status !== 'approved') await RefreshToken.updateMany({ user: u.id }, { revoked: true });
  await audit(req, `user.${status}`, { actor: req.user, target: u.email });
  res.json({ user: u.toPublic() });
}));

r.get('/audit', ah(async (_req, res) => {
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(200);
  res.json({ logs });
}));

export default r;
