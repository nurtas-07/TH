import { Telegraf } from 'telegraf';
import dotenv from 'dotenv';
import { processParentMessage } from '../messages/message.service';

dotenv.config();

const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN || '');

// Middleware to handle parent messages
bot.on('text', async (ctx) => {
  const parentTelegramId = ctx.from.id.toString();
  const text = ctx.message.text;

  // For MVP, we assume the parent is sending a message to a specific teacher.
  // In a real app, we'd have a way to select the teacher.
  // Here, we'll use a mock teacher ID for demonstration or look it up from the DB.
  // For simplicity, let's assume the parent is already linked to a teacher.

  try {
    // In a real scenario, we'd need to know WHICH teacher the parent is messaging.
    // For the MVP, let's assume there's a default teacher for each parent.
    // We'll fetch the teacher linked to the parent's student.
    
    // This is a simplified lookup for the MVP
    const result = await processParentMessage(parentTelegramId, 'MOCK_TEACHER_ID', text);

    if (result.status === 'queued') {
      await ctx.reply(result.reply);
    } else if (result.status === 'delivered') {
      // Send moderated message to teacher
      if (result.teacherTelegramId) {
        await bot.telegram.sendMessage(
          result.teacherTelegramId,
          `New message from parent:\n\n${result.moderatedText}`
        );
        await ctx.reply('Ваше сообщение отправлено учителю.');
      }
    }
  } catch (error) {
    console.error('Bot Error:', error);
    await ctx.reply('Произошла ошибка при отправке сообщения. Попробуйте позже.');
  }
});

export default bot;
