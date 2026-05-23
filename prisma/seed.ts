import { PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting seed...');

  const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@ciinfo.com';
  const adminName = process.env.ADMIN_NAME ?? 'Administrador';
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'Admin@123456';

  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existing) {
    const hashed = await bcrypt.hash(adminPassword, 12);
    await prisma.user.create({
      data: {
        name: adminName,
        email: adminEmail,
        password: hashed,
        role: Role.ADMIN,
        isActive: true,
      },
    });
    console.log(`✅ Admin created: ${adminEmail}`);
  } else {
    console.log(`ℹ️  Admin already exists: ${adminEmail}`);
  }

  // Demo encargado
  const encargadoEmail = 'encargado@ciinfo.com';
  const existingEnc = await prisma.user.findUnique({ where: { email: encargadoEmail } });
  if (!existingEnc) {
    const hashed = await bcrypt.hash('Encargado@123', 12);
    await prisma.user.create({
      data: {
        name: 'Encargado Demo',
        email: encargadoEmail,
        password: hashed,
        role: Role.ENCARGADO,
        isActive: true,
      },
    });
    console.log(`✅ Encargado created: ${encargadoEmail}`);
  }

  // Demo estudiante
  const estudianteEmail = 'estudiante@ciinfo.com';
  const existingEst = await prisma.user.findUnique({ where: { email: estudianteEmail } });
  if (!existingEst) {
    const hashed = await bcrypt.hash('Estudiante@123', 12);
    await prisma.user.create({
      data: {
        name: 'Estudiante Demo',
        email: estudianteEmail,
        password: hashed,
        role: Role.ESTUDIANTE,
        isActive: true,
      },
    });
    console.log(`✅ Estudiante created: ${estudianteEmail}`);
  }

  // Demo announcement
  const admin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (admin) {
    const count = await prisma.announcement.count();
    if (count === 0) {
      await prisma.announcement.create({
        data: {
          title: 'Bienvenidos a CI Info',
          content: 'Esta es la plataforma de gestión institucional. Aquí encontrarás comunicados, tareas y toda la información relevante.',
          excerpt: 'Bienvenidos a la plataforma institucional.',
          category: 'GENERAL',
          isPublished: true,
          publishedAt: new Date(),
          authorId: admin.id,
        },
      });
      console.log('✅ Demo announcement created');
    }
  }

  console.log('✅ Seed completed!');
  console.log('\nDemo credentials:');
  console.log(`  Admin:      ${adminEmail} / ${adminPassword}`);
  console.log('  Encargado:  encargado@ciinfo.com / Encargado@123');
  console.log('  Estudiante: estudiante@ciinfo.com / Estudiante@123');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
