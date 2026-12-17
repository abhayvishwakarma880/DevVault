import crypto from 'crypto';
console.log('JWT_ACCESS_SECRET=' + crypto.randomBytes(48).toString('hex'));
console.log('VAULT_MASTER_KEY=' + crypto.randomBytes(32).toString('hex'));
