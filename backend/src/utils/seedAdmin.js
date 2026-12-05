require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');

const seedAdmin = async () => {
  const email = process.env.ADMIN_EMAIL || 'admin@carevanta.ai';
  const password = process.env.ADMIN_PASSWORD || 'Admin@12345';
  const name = process.env.ADMIN_NAME || 'CareVanta Admin';

  await connectDB();

  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`Admin user already exists: ${email}`);
  } else {
    await User.create({
      name,
      email,
      password,
      role: 'admin',
      isActive: true,
    });
    console.log(`Admin user created: ${email}`);
  }

  await mongoose.disconnect();
};

seedAdmin().catch((err) => {
  console.error('Failed to seed admin user:', err.message);
  process.exit(1);
});
