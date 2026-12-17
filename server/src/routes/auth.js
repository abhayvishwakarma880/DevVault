import { Router } from 'express';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import { User } from '../models/User.js';
import { RefreshToken } from '../models/RefreshToken.js';
import { config } from '../config.js';
import { requireAuth } from '../middleware/auth.js';
import { ah, audit, hashPassword, dummyHash, HttpError } from '../utils/helpers.js';
import { randomToken, sha256, sealMaster, openMaster } from '../utils/crypto.js';

const r = Router();
const COOKIE = 'dv_rt';
const cookieOpts = {
  httpOnly: true, secure: config.isProd, sameSite: 'strict', path: '/api/auth',
  maxAge: config.refreshDays * 864e5,
};

const password = z.string().min(12, 'Password must be at least 12 characters').max(128)
  .refine((p) => /[a-z]/.test(p) && /[A-Z]/.test(p) && /\d/.test(p) && /[^A-Za-z0-9]/.test(p),
    'Password needs upper and lower case letters, a number and a symbol');

const signAccess = (u) => jwt.sign({ sub: u.id, role: u.role }, config.jwtAccessSecret,
  { algorithm: 'HS256', expiresIn: '10m' });

async function issueRefresh(req, res, user, family = randomToken(16)) {
  const raw = randomToken();
  await RefreshToken.create({
    user: user.id, family, tokenHash: sha256(raw), ip: req.ip,
    ua: req.get('user-agent')?.slice(0, 200),
    expiresAt: new Date(Date.now() + config.refreshDays * 864e5),
  });
  res.cookie(COOKIE, raw, cookieOpts);
}

const STATUS_MSG = {
  pending: 'Your account is waiting for superadmin verification. You will be able to sign in once it is approved.',
  rejected: 'Your registration was rejected by the superadmin.',
  suspended: 'Your account is suspended. Contact the superadmin.',
};

r.post('/register', ah(async (req, res) => {
  const d = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().toLowerCase().email().max(200),
    password,
  }).parse(req.body);
  const hash = await hashPassword(d.password); // same work whether or not the email exists
  try {
    if (!(await User.exists({ email: d.email }))) {
      await User.create({ name: d.name, email: d.email, passwordHash: hash });
      await audit(req, 'user.register', { actor: { email: d.email } });
    }
  } catch (e) { if (e.code !== 11000) throw e; }
  // Identical response for new and existing emails (no account enumeration).
  res.status(202).json({ message: 'Registration received. A superadmin must verify your account before you can sign in.' });
}));

r.post('/login', ah(async (req, res) => {
  const { email, password: pw, totp } = z.object({
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(1).max(200),
    totp: z.string().regex(/^\d{6}$/).optional(),
  }).parse(req.body);

  const user = await User.findOne({ email });
  if (!user) {
    await argon2.verify(await dummyHash(), pw).catch(() => {});
    await audit(req, 'login.fail', { actor: { email } });
    throw new HttpError(401, 'Invalid email or password');
  }
  if (user.lockUntil && user.lockUntil > new Date())
    throw new HttpError(429, 'Too many failed attempts. Try again in a few minutes.');

  const fail = async (msg) => {
    user.failedLogins += 1;
    if (user.failedLogins >= 5) { user.lockUntil = new Date(Date.now() + 15 * 60e3); user.failedLogins = 0; }
    await user.save();
    await audit(req, 'login.fail', { actor: user });
    throw new HttpError(401, msg);
  };

  if (!(await argon2.verify(user.passwordHash, pw))) await fail('Invalid email or password');
  if (user.status !== 'approved') return res.status(403).json({ error: STATUS_MSG[user.status], status: user.status });

  if (user.twoFA.enabled) {
    if (!totp) return res.json({ twoFARequired: true });
    if (!authenticator.check(totp, openMaster(user.twoFA.secretEnc, user.id))) await fail('Invalid authentication code');
  }

  user.failedLogins = 0; user.lockUntil = undefined; user.lastLoginAt = new Date();
  await user.save();
  await issueRefresh(req, res, user);
  await audit(req, 'login.ok', { actor: user });
  res.json({ accessToken: signAccess(user), user: user.toPublic() });
}));

// Refresh-token rotation with reuse detection: replaying an old token kills the whole session family.
r.post('/refresh', ah(async (req, res) => {
  const raw = req.cookies[COOKIE];
  const deny = () => { res.clearCookie(COOKIE, { ...cookieOpts, maxAge: undefined }); return res.status(401).json({ error: 'Not signed in' }); };
  if (!raw) return deny();
  const t = await RefreshToken.findOne({ tokenHash: sha256(raw) });
  if (!t) return deny();
  if (t.revoked) {
    await RefreshToken.updateMany({ family: t.family }, { revoked: true });
    await audit(req, 'token.reuse_detected', { target: String(t.user) });
    return deny();
  }
  if (t.expiresAt < new Date()) return deny();
  const user = await User.findById(t.user);
  if (!user || user.status !== 'approved') return deny();
  t.revoked = true; await t.save();
  await issueRefresh(req, res, user, t.family);
  res.json({ accessToken: signAccess(user), user: user.toPublic() });
}));

r.post('/logout', ah(async (req, res) => {
  const raw = req.cookies[COOKIE];
  if (raw) await RefreshToken.updateMany({ tokenHash: sha256(raw) }, { revoked: true });
  res.clearCookie(COOKIE, { ...cookieOpts, maxAge: undefined });
  res.json({ ok: true });
}));

r.get('/me', requireAuth, (req, res) => res.json({ user: req.user.toPublic() }));

r.post('/password', requireAuth, ah(async (req, res) => {
  const d = z.object({ current: z.string().max(200), next: password }).parse(req.body);
  if (!(await argon2.verify(req.user.passwordHash, d.current))) throw new HttpError(401, 'Current password is wrong');
  req.user.passwordHash = await hashPassword(d.next);
  await req.user.save();
  await RefreshToken.updateMany({ user: req.user.id }, { revoked: true });
  res.clearCookie(COOKIE, { ...cookieOpts, maxAge: undefined });
  await audit(req, 'password.change', { actor: req.user });
  res.json({ ok: true });
}));

// ---- Two-factor (TOTP) ----
r.post('/2fa/setup', requireAuth, ah(async (req, res) => {
  if (req.user.twoFA.enabled) throw new HttpError(400, 'Two-factor is already on');
  const secret = authenticator.generateSecret();
  req.user.twoFA.pendingSecretEnc = sealMaster(secret, req.user.id);
  await req.user.save();
  const qr = await QRCode.toDataURL(authenticator.keyuri(req.user.email, 'DevVault', secret));
  res.json({ secret, qr });
}));

r.post('/2fa/enable', requireAuth, ah(async (req, res) => {
  const { code } = z.object({ code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code') }).parse(req.body);
  const enc = req.user.twoFA.pendingSecretEnc;
  if (!enc) throw new HttpError(400, 'Start setup first');
  if (!authenticator.check(code, openMaster(enc, req.user.id))) throw new HttpError(400, 'Invalid code');
  req.user.twoFA.secretEnc = enc; req.user.twoFA.pendingSecretEnc = undefined; req.user.twoFA.enabled = true;
  await req.user.save();
  await audit(req, '2fa.enable', { actor: req.user });
  res.json({ user: req.user.toPublic() });
}));

r.post('/2fa/disable', requireAuth, ah(async (req, res) => {
  const d = z.object({ password: z.string().max(200), code: z.string().regex(/^\d{6}$/) }).parse(req.body);
  if (!req.user.twoFA.enabled) throw new HttpError(400, 'Two-factor is off');
  if (!(await argon2.verify(req.user.passwordHash, d.password))) throw new HttpError(401, 'Password is wrong');
  if (!authenticator.check(d.code, openMaster(req.user.twoFA.secretEnc, req.user.id))) throw new HttpError(401, 'Invalid code');
  req.user.twoFA = { enabled: false };
  await req.user.save();
  await audit(req, '2fa.disable', { actor: req.user });
  res.json({ user: req.user.toPublic() });
}));

export default r;
