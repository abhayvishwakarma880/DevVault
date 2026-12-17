import argon2 from 'argon2';
import { AuditLog } from '../models/AuditLog.js';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export const ah = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const hashPassword = (pw) =>
  argon2.hash(pw, { type: argon2.argon2id, memoryCost: 2 ** 16, timeCost: 3, parallelism: 1 });

let dummy;
export const dummyHash = async () => (dummy ??= await hashPassword('timing-equaliser-password'));

export const audit = (req, action, { actor, target, meta } = {}) =>
  AuditLog.create({
    actor: actor?.id, actorEmail: actor?.email, action, target, meta,
    ip: req.ip, ua: req.get('user-agent')?.slice(0, 200),
  }).catch(() => {});
