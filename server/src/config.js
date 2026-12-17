import 'dotenv/config';

const need = (k) => {
  if (!process.env[k]) { console.error(`Missing required env var: ${k}`); process.exit(1); }
  return process.env[k];
};

const masterKey = Buffer.from(need('VAULT_MASTER_KEY'), 'hex');
if (masterKey.length !== 32) { console.error('VAULT_MASTER_KEY must be 64 hex chars (32 bytes)'); process.exit(1); }
if (need('JWT_ACCESS_SECRET').length < 32) { console.error('JWT_ACCESS_SECRET is too short'); process.exit(1); }

export const config = {
  port: Number(process.env.PORT || 5000),
  isProd: process.env.NODE_ENV === 'production',
  mongoUri: need('MONGO_URI'),
  clientOrigin: need('CLIENT_ORIGIN'),
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET,
  masterKey,
  trustProxy: Number(process.env.TRUST_PROXY || 0),
  serveClient: process.env.SERVE_CLIENT === 'true',
  refreshDays: 7,
  superadmin: {
    name: process.env.SUPERADMIN_NAME || 'Super Admin',
    email: need('SUPERADMIN_EMAIL').toLowerCase(),
    password: need('SUPERADMIN_PASSWORD'),
  },
};
