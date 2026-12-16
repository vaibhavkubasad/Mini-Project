import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma.js';

async function seed() {
  console.log('Seeding initial Admin user...');
  const hashPrabhat = await bcrypt.hash('Prabhat@123', 10);

  const admin = await prisma.user.upsert({
    where: { username: 'prabhatjain' },
    update: {
      password: hashPrabhat,
      name: 'Prabhat Jain',
      role: 'Admin',
      contactNo: '+91 8762983290',
      status: 'Active',
    },
    create: {
      username: 'prabhatjain',
      password: hashPrabhat,
      name: 'Prabhat Jain',
      role: 'Admin',
      contactNo: '+91 8762983290',
      status: 'Active',
    },
  });

  console.log('[OK] Admin user setup completed:', admin.username, admin.name, admin.role);
  process.exit(0);
}

seed().catch((err) => {
  console.error('SEED ERROR:', err);
  process.exit(1);
});
