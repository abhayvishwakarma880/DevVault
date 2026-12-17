import { Router } from 'express';
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { Project } from '../models/Project.js';
import { requireAuth } from '../middleware/auth.js';
import { ah, audit, HttpError } from '../utils/helpers.js';
import { newDataKey, unwrapDataKey, encryptText, decryptText } from '../utils/crypto.js';

const r = Router();
r.use(requireAuth);

const revealLimiter = rateLimit({ windowMs: 60e3, limit: 30, standardHeaders: true, legacyHeaders: false });
const envName = z.string().regex(/^[a-z0-9_-]{1,30}$/, 'Environment name: a-z, 0-9, - or _ (max 30)');
const keyAad = (p) => `${p.id}:${p.owner}`;

// Every lookup is scoped to the signed-in owner. Someone else's project is simply "not found".
async function mine(req) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'Project not found');
  const p = await Project.findOne({ _id: req.params.id, owner: req.user.id });
  if (!p) throw new HttpError(404, 'Project not found');
  return p;
}
const view = (p) => ({
  id: p.id, name: p.name, description: p.description, createdAt: p.createdAt,
  envs: p.envs.map((e) => ({ name: e.name, updatedAt: e.updatedAt })),
});

r.get('/', ah(async (req, res) => {
  const list = await Project.find({ owner: req.user.id }).sort({ updatedAt: -1 });
  res.json({ projects: list.map(view) });
}));

r.post('/', ah(async (req, res) => {
  const d = z.object({ name: z.string().trim().min(1).max(80), description: z.string().trim().max(300).optional() }).parse(req.body);
  const _id = new mongoose.Types.ObjectId();
  const { wrapped } = newDataKey(`${_id}:${req.user.id}`);
  try {
    const p = await Project.create({ _id, owner: req.user.id, name: d.name, description: d.description, wrappedKey: wrapped });
    await audit(req, 'project.create', { actor: req.user, target: p.id });
    res.status(201).json({ project: view(p) });
  } catch (e) {
    if (e.code === 11000) throw new HttpError(409, 'You already have a project with this name');
    throw e;
  }
}));

r.get('/:id', ah(async (req, res) => res.json({ project: view(await mine(req)) })));

r.delete('/:id', ah(async (req, res) => {
  const p = await mine(req);
  await p.deleteOne();
  await audit(req, 'project.delete', { actor: req.user, target: p.id, meta: { name: p.name } });
  res.json({ ok: true });
}));

r.get('/:id/envs/:env', revealLimiter, ah(async (req, res) => {
  const name = envName.parse(req.params.env);
  const p = await mine(req);
  const e = p.envs.find((x) => x.name === name);
  if (!e) throw new HttpError(404, 'Environment not found');
  const dek = unwrapDataKey(p.wrappedKey, keyAad(p));
  const content = decryptText(dek, e.cipher, `${p.id}:${name}`);
  await audit(req, 'env.reveal', { actor: req.user, target: `${p.id}/${name}` });
  res.set('Cache-Control', 'no-store').json({ content });
}));

r.put('/:id/envs/:env', ah(async (req, res) => {
  const name = envName.parse(req.params.env);
  const { content } = z.object({ content: z.string().max(100_000, 'Too large (max 100 KB)') }).parse(req.body);
  const p = await mine(req);
  const dek = unwrapDataKey(p.wrappedKey, keyAad(p));
  const cipher = encryptText(dek, content, `${p.id}:${name}`);
  const e = p.envs.find((x) => x.name === name);
  if (e) { e.cipher = cipher; e.updatedAt = new Date(); }
  else {
    if (p.envs.length >= 10) throw new HttpError(400, 'Maximum 10 environments per project');
    p.envs.push({ name, cipher, updatedAt: new Date() });
  }
  await p.save();
  await audit(req, e ? 'env.update' : 'env.create', { actor: req.user, target: `${p.id}/${name}` });
  res.json({ ok: true });
}));

r.delete('/:id/envs/:env', ah(async (req, res) => {
  const name = envName.parse(req.params.env);
  const p = await mine(req);
  const before = p.envs.length;
  p.envs = p.envs.filter((x) => x.name !== name);
  if (p.envs.length === before) throw new HttpError(404, 'Environment not found');
  await p.save();
  await audit(req, 'env.delete', { actor: req.user, target: `${p.id}/${name}` });
  res.json({ ok: true });
}));

export default r;
