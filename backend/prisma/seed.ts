import { PrismaClient, RoleName } from '@prisma/client';
import { hash } from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword || adminPassword.length < 24) {
    throw new Error('ADMIN_EMAIL and a strong ADMIN_PASSWORD (at least 24 characters) must be configured.');
  }

  for (const name of Object.values(RoleName)) {
    await prisma.role.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  const adminRole = await prisma.role.findUniqueOrThrow({
    where: { name: RoleName.ADMIN },
  });

  const passwordHash = await hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      fullName: 'CloudOps Administrator',
      passwordHash,
      roleId: adminRole.id,
      isActive: true,
    },
    create: {
      fullName: 'CloudOps Administrator',
      email: adminEmail,
      passwordHash,
      roleId: adminRole.id,
    },
  });

  console.log(`Administrator account ensured for ${adminEmail}.`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
