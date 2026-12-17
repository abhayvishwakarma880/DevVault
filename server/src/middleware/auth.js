import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { User } from '../models/User.js';
import { ah } from '../utils/helpers.js';

export const requireAuth = ah(async (req, res, next) => {
  const h = req.get('authorization') || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Not signed in' });
  let payload;
  try { payload = jwt.verify(token, config.jwtAccessSecret, { algorithms: ['HS256'] }); }
  catch { return res.status(401).json({ error: 'Session expired' }); }
  // Re-check the DB on every request: suspending a user takes effect immediately.
  const user = await User.findById(payload.sub);
  if (!user || user.status !== 'approved') return res.status(401).json({ error: 'Not signed in' });
  req.user = user;
  next();
});

export const requireSuperadmin = (req, res, next) => {
  if (req.user.role !== 'superadmin') return res.status(403).json({ error: 'Forbidden' });
  if (config.isProd && !req.user.twoFA.enabled)
    return res.status(403).json({ error: 'Turn on two-factor authentication to use the admin panel.', code: '2FA_REQUIRED' });
  next();
};
