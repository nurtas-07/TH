import { PrismaClient, MessageStatus } from '@prisma/client';
import { moderateMessage } from '../ai/ai.service';
import { isWithinWorkingHours } from '../schedules/schedule.service';

const prisma = new PrismaClient();

export async function processParentMessage(
  parentTelegramId: string,
  teacherTelegramId: string,
  text: string
) {
  try {
    // 1. Find parent and teacher
    const parent = await prisma.user.findUnique({
      where: { telegramId: parentTelegramId },
      include: { parentProfile: true },
    });

    const teacher = await prisma.user.findUnique({
      where: { telegramId: teacherTelegramId },
      include: { teacherProfile: true },
    });

    if (!parent?.parentProfile || !teacher?.teacherProfile) {
      throw new Error('Parent or Teacher not found');
    }

    // 2. Find or create conversation
    let conversation = await prisma.conversation.findFirst({
      where: {
        parentId: parent.parentProfile.id,
        teacherId: teacher.teacherProfile.id,
      },
    });

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          parentId: parent.parentProfile.id,
          teacherId: teacher.teacherProfile.id,
        },
      });
    }

    // 3. Check working hours
    const isWorking = await isWithinWorkingHours(teacher.teacherProfile.id);

    if (!isWorking) {
      // Queue message
      const message = await prisma.message.create({
        data: {
          conversationId: conversation.id,
          senderId: parent.id,
          originalText: text,
          status: MessageStatus.QUEUED,
        },
      });

      return {
        status: 'queued',
        reply: 'Учитель ответит в рабочее время',
        message,
      };
    }

    // 4. Moderate message
    const moderation = await moderateMessage(text);

    // 5. Save moderated message
    const message = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: parent.id,
        originalText: text,
        moderatedText: moderation.moderated_text,
        isToxic: moderation.is_toxic,
        status: MessageStatus.MODERATED,
      },
    });

    return {
      status: 'delivered',
      moderatedText: moderation.moderated_text,
      isToxic: moderation.is_toxic,
      teacherTelegramId: teacher.telegramId,
      message,
    };
  } catch (error) {
    console.error('Process Message Error:', error);
    throw error;
  }
}
