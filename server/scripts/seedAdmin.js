import mongoose from 'mongoose';
import '../config/env.js';
import { connectDB } from '../config/db.js';
import { User } from '../models/index.js';
import { hashPassword } from '../utils/authUtils.js';

const seedAdmin = async () => {
  const adminName = (process.env.ADMIN_NAME || '').trim();
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '';
  const adminPhone = (process.env.ADMIN_PHONE || '+10000000000').trim();

  if (!adminName || !adminEmail || !adminPassword) {
    console.error(
      'Missing required environment variables: ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be set in server/.env.'
    );
    process.exit(1);
  }

  try {
    await connectDB();

    const existingUser = await User.findOne({ email: adminEmail });
    if (existingUser) {
      if (existingUser.role !== 'admin') {
        console.error(
          `A non-admin user already exists with email ${adminEmail}. Aborting seed without modifying existing record.`
        );
        process.exitCode = 1;
      } else {
        console.log(
          `Admin account already exists (${existingUser.email}). Skipping duplicate creation.`
        );
      }
      return;
    }

    const passwordHash = await hashPassword(adminPassword);

    const createdAdmin = await User.create({
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: 'admin',
      phone: adminPhone,
      isActive: true,
    });

    console.log(`Admin account seeded successfully (${createdAdmin.email}).`);
  } catch (error) {
    console.error(`Admin seed failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  }
};

seedAdmin();
