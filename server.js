import http from 'node:http';
import app from './src/app.js';
import { env } from './src/common/config/env.js';
import { redis } from './src/common/config/redis.js';
import { initSocket } from './src/sockets/socket.js';


async function startServer() {
  await redis.ping();
  console.log('Redis PING successful');

  const server = http.createServer(app);
  await initSocket(server);
  server.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});