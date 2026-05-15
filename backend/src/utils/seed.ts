// src/utils/seed.ts
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import User from '../models/User';
import { UserRole } from '../types';

dotenv.config({ path: path.join(__dirname, '../../.env') });

const seedUsers = [
  { email: 'admin@test.com', password: '123456', role: UserRole.ADMIN, fullName: 'Admin User' },
  { email: 'sales@test.com', password: '123456', role: UserRole.SALES, fullName: 'Sales Manager' },
  { email: 'sanction@test.com', password: '123456', role: UserRole.SANCTION, fullName: 'Sanction Officer' },
  { email: 'disbursement@test.com', password: '123456', role: UserRole.DISBURSEMENT, fullName: 'Disbursement Officer' },
  { email: 'collection@test.com', password: '123456', role: UserRole.COLLECTION, fullName: 'Collection Agent' },
  {
    email: 'borrower@test.com',
    password: '123456',
    role: UserRole.BORROWER,
    fullName: 'John Borrower',
    panNumber: 'ABCDE1234F',
    dateOfBirth: new Date('1992-06-15'),
    monthlySalary: 55000,
    employmentMode: 'Salaried',
    breStatus: 'PASSED',
  },
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI as string);
    console.log('✅ Connected to MongoDB');

    // Clear existing users
    await User.deleteMany({});
    console.log('🗑️  Cleared existing users');

    // Insert seed users
    for (const userData of seedUsers) {
      await User.create(userData);
      console.log(`👤 Created: ${userData.email} (${userData.role})`);
    }

    console.log('\n✅ Seed completed successfully!\n');
    console.log('📋 Demo Credentials:');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    seedUsers.forEach((u) => {
      console.log(`  ${u.role.padEnd(14)} | ${u.email}`);
    });
    console.log('  Password for all: 123456');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

seed();
