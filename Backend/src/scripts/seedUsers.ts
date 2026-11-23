import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';

async function seed() {
  console.log('Starting user seeding...');
  const hashFactory = await bcrypt.hash('factory123', 10);
  const hashPrabhat = await bcrypt.hash('Prabhat@123', 10);

  // 1. Update/upsert prabhatjain
  await prisma.user.upsert({
    where: { username: 'prabhatjain' },
    update: { password: hashPrabhat, role: 'Admin', status: 'Active' },
    create: {
      username: 'prabhatjain',
      password: hashPrabhat,
      name: 'Prabhat Jain',
      role: 'Admin',
      contactNo: '+91 8762983290',
      status: 'Active',
    },
  });

  // 2. Admin
  await prisma.user.upsert({
    where: { username: 'admin' },
    update: { password: hashFactory, role: 'Admin', status: 'Active' },
    create: {
      username: 'admin',
      password: hashFactory,
      name: 'System Administrator',
      role: 'Admin',
      contactNo: '+91 99999 00000',
      status: 'Active',
    },
  });

  // 3. General Manager
  await prisma.user.upsert({
    where: { username: 'general.manager' },
    update: { password: hashFactory, role: 'General Manager', status: 'Active' },
    create: {
      username: 'general.manager',
      password: hashFactory,
      name: 'Rajesh Sharma',
      role: 'General Manager',
      contactNo: '+91 98765 00001',
      status: 'Active',
    },
  });

  // 4. rajesh
  await prisma.user.upsert({
    where: { username: 'rajesh' },
    update: { password: hashFactory, role: 'General Manager', status: 'Active' },
    create: {
      username: 'rajesh',
      password: hashFactory,
      name: 'Rajesh Sharma',
      role: 'General Manager',
      contactNo: '+91 98765 00001',
      status: 'Active',
    },
  });

  // 5. Production Supervisor
  await prisma.user.upsert({
    where: { username: 'production.supervisor' },
    update: { password: hashFactory, role: 'Production Supervisor', status: 'Active' },
    create: {
      username: 'production.supervisor',
      password: hashFactory,
      name: 'Suresh Patil',
      role: 'Production Supervisor',
      contactNo: '+91 98765 00002',
      status: 'Active',
    },
  });

  // 6. Quality Inspector
  await prisma.user.upsert({
    where: { username: 'quality.inspector' },
    update: { password: hashFactory, role: 'Quality Inspector', status: 'Active' },
    create: {
      username: 'quality.inspector',
      password: hashFactory,
      name: 'Ananya Deshmukh',
      role: 'Quality Inspector',
      contactNo: '+91 98765 00003',
      status: 'Active',
    },
  });

  // 7. Sales Manager
  await prisma.user.upsert({
    where: { username: 'sales.manager' },
    update: { password: hashFactory, role: 'Sales Manager', status: 'Active' },
    create: {
      username: 'sales.manager',
      password: hashFactory,
      name: 'Vikram Sethi',
      role: 'Sales Manager',
      contactNo: '+91 98765 00004',
      status: 'Active',
    },
  });

  const all = await prisma.user.findMany({
    select: { userId: true, username: true, role: true, status: true },
  });
  console.log('SUCCESSFULLY SEEDED USERS:', all);
  process.exit(0);
}

seed().catch((err) => {
  console.error('SEED ERROR:', err);
  process.exit(1);
});
