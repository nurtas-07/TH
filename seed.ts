import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // 1. Create a school
  const school = await prisma.school.upsert({
    where: { name: 'School No. 1' },
    update: {},
    create: { name: 'School No. 1' },
  });

  // 2. Create a teacher
  const teacherUser = await prisma.user.upsert({
    where: { telegramId: 'TEACHER_TG_ID' },
    update: {},
    create: {
      telegramId: 'TEACHER_TG_ID',
      role: Role.TEACHER,
      teacherProfile: {
        create: {
          schoolId: school.id,
        },
      },
    },
    include: { teacherProfile: true },
  });

  // 3. Create a parent
  const parentUser = await prisma.user.upsert({
    where: { telegramId: 'PARENT_TG_ID' },
    update: {},
    create: {
      telegramId: 'PARENT_TG_ID',
      role: Role.PARENT,
      parentProfile: {
        create: {},
      },
    },
    include: { parentProfile: true },
  });

  // 4. Create a student and link to teacher and parent
  if (teacherUser.teacherProfile && parentUser.parentProfile) {
    await prisma.student.create({
      data: {
        name: 'John Doe',
        parentId: parentUser.parentProfile.id,
        teacherId: teacherUser.teacherProfile.id,
      },
    });

    // 5. Create teacher schedule (Mon-Fri, 09:00-17:00)
    for (let i = 1; i <= 5; i++) {
      await prisma.teacherSchedule.create({
        data: {
          teacherId: teacherUser.teacherProfile.id,
          dayOfWeek: i,
          startTime: '09:00',
          endTime: '17:00',
        },
      });
    }
  }

  console.log('Seed data created successfully');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
