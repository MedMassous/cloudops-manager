
import { PrismaClient, RoleName } from '@prisma/client';
import { hash } from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  // Create all roles if they do not exist
  for (const name of Object.values(RoleName)) {
    await prisma.role.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  // Get the ADMIN role
  const adminRole = await prisma.role.findUniqueOrThrow({
    where: { name: RoleName.ADMIN },
  });

  // Generate admin password hash
  const passwordHash = await hash('Admin123!', 12);

  // Create or update the admin account
  await prisma.user.upsert({
    where: { email: 'admin@cloudops.local' },
    update: {
      fullName: 'CloudOps Administrator',
      passwordHash,
      roleId: adminRole.id,
      isActive: true,
    },
    create: {
      fullName: 'CloudOps Administrator',
      email: 'admin@cloudops.local',
      passwordHash,
      roleId: adminRole.id,
    },
  });

  console.log('Admin account seeded successfully.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
