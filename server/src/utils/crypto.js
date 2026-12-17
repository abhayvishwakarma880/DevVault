import crypto from 'crypto';
import { config } from '../config.js';

// AES-256-GCM. Output format: iv.tag.ciphertext (base64). AAD binds a blob to its context,
// so a ciphertext copied to another project/user fails authentication.
const seal = (key, text, aad) => {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  if (aad) c.setAAD(Buffer.from(aad));
  const ct = Buffer.concat([c.update(text, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), ct].map((b) => b.toString('base64')).join('.');
};

const open = (key, blob, aad) => {
  const [iv, tag, ct] = blob.split('.').map((s) => Buffer.from(s, 'base64'));
  const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
  if (aad) d.setAAD(Buffer.from(aad));
  d.setAuthTag(tag);
  return Buffer.concat([d.update(ct), d.final()]).toString('utf8');
};

// Envelope encryption: every project has its own random data key (DEK),
// the DEK is wrapped with the master key (KEK) from the server environment.
export const newDataKey = (aad) => {
  const dek = crypto.randomBytes(32);
  return { dek, wrapped: seal(config.masterKey, dek.toString('base64'), aad) };
};
export const unwrapDataKey = (wrapped, aad) => Buffer.from(open(config.masterKey, wrapped, aad), 'base64');
export const encryptText = (dek, text, aad) => seal(dek, text, aad);
export const decryptText = (dek, blob, aad) => open(dek, blob, aad);

export const sealMaster = (text, aad) => seal(config.masterKey, text, aad);
export const openMaster = (blob, aad) => open(config.masterKey, blob, aad);

export const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
export const randomToken = (n = 48) => crypto.randomBytes(n).toString('base64url');
