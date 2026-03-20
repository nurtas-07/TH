import express from 'express';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import bot from './modules/bot/bot';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const port = process.env.PORT || 3000;

app.use(express.json());

// Health check route
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Example API route to get teacher's messages
app.get('/api/teachers/:id/messages', async (req, res) => {
  const { id } = req.params;
  try {
    const messages = await prisma.message.findMany({
      where: {
        conversation: {
          teacherId: id,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    res.json(messages);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

// Start the Telegram bot
bot.launch().then(() => {
  console.log('Telegram bot started');
}).catch((err) => {
  console.error('Failed to start Telegram bot:', err);
});

// Start the Express server
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});

// Graceful shutdown
process.once('SIGINT', () => {
  bot.stop('SIGINT');
  prisma.$disconnect();
});
process.once('SIGTERM', () => {
  bot.stop('SIGTERM');
  prisma.$disconnect();
});

export default app;
