import express from 'express';
import { prisma } from './utils/prisma';
import importRoutes from './routes/import';
import contactsRoutes from './routes/contacts';
import embeddingsRoutes from './routes/embeddings';
import classifyRoutes from './routes/classify';
import exportRoutes from './routes/export';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use('/import', importRoutes);
app.use('/contacts', contactsRoutes);
app.use('/embeddings', embeddingsRoutes);
app.use('/classify', classifyRoutes);
app.use('/export', exportRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

async function main() {
  await prisma.$connect();
  console.log('Database connected');

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
