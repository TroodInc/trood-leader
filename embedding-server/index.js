const express = require('express');

const app = express();
const PORT = 3001;
const VECTOR_SIZE = 384;

app.use(express.json());

function createMockVector(text) {
  const seed = Array.from(text || '').reduce((sum, char) => sum + char.charCodeAt(0), 0);

  return Array.from({ length: VECTOR_SIZE }, (_, index) => {
    const value = Math.sin(seed + index) * 0.5 + 0.5;
    return Number(value.toFixed(6));
  });
}

app.post('/embed', (req, res) => {
  const { text } = req.body || {};

  if (typeof text !== 'string') {
    return res.status(400).json({ error: 'text must be a string' });
  }

  return res.json({
    vector: createMockVector(text),
  });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Embedding server running on port ${PORT}`);
});
