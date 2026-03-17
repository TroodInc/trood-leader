export const config = {
  emailOctopus: {
    apiKey: process.env.EMAILOCTOPUS_API_KEY || '',
    listId: process.env.EMAILOCTOPUS_LIST_ID || '',
    baseUrl: 'https://emailoctopus.com/api/1.6',
  },
  embedding: {
    apiUrl: process.env.EMBEDDING_API_URL || 'http://localhost:3001/embed',
    version: process.env.EMBEDDING_VERSION || 'v1',
    timeoutMs: 5000,
  },
  messageAggregation: {
    lastN: 3,
  },
};
