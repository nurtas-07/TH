import { DateTime } from 'luxon';
import { PrismaClient, TeacherProfile, TeacherSchedule } from '@prisma/client';

const prisma = new PrismaClient();

export async function isWithinWorkingHours(teacherId: string): Promise<boolean> {
  try {
    // Get current time in teacher's timezone (defaulting to UTC for MVP)
    const now = DateTime.now();
    const dayOfWeek = now.weekday % 7; // Luxon: 1=Mon, 7=Sun. Prisma: 0=Sun, 1=Mon...
    const currentTime = now.toFormat('HH:mm');

    const schedule = await prisma.teacherSchedule.findFirst({
      where: {
        teacherId: teacherId,
        dayOfWeek: dayOfWeek,
      },
    });

    if (!schedule) {
      return false; // No schedule defined for this day
    }

    const { startTime, endTime } = schedule;

    // Simple string comparison for HH:mm format
    return currentTime >= startTime && currentTime <= endTime;
  } catch (error) {
    console.error('Schedule Check Error:', error);
    return false; // Default to outside working hours on error
  }
}
