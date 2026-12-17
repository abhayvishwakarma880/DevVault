import mongoose from 'mongoose';
import app from './app.js';
import { config } from './config.js';
import { User } from './models/User.js';
import { hashPassword } from './utils/helpers.js';

await mongoose.connect(config.mongoUri);

const { email, name, password } = config.superadmin;
if (!(await User.exists({ role: 'superadmin' }))) {
  await User.create({ name, email, passwordHash: await hashPassword(password), role: 'superadmin', status: 'approved' });
  console.log(`Superadmin created: ${email} (change the password and enable 2FA now)`);
}

app.listen(config.port, () => console.log(`DevVault API on :${config.port}`));
