import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';

// Load .env.local
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const UserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
}, { timestamps: true });

const User = mongoose.models.User || mongoose.model('User', UserSchema);

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not defined in .env.local');
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB');

  const email = 'admin@ag.in';
  const password = 'admin123';

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    console.log('Admin user already exists. Overwriting password...');
    existingUser.passwordHash = await bcrypt.hash(password, 10);
    await existingUser.save();
    console.log('Password updated.');
  } else {
    console.log('Creating new admin user...');
    const passwordHash = await bcrypt.hash(password, 10);
    await User.create({ email, passwordHash });
    console.log('Admin user created successfully.');
  }

  await mongoose.disconnect();
  console.log('Disconnected from MongoDB');
}

seed().catch(console.error);
