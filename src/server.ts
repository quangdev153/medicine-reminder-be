import { createServer } from 'node:http';
import { connectMongo } from './infra/mongodb/mongoose-connection.js';
import { createApp } from './shared/app.js';

const port = Number.parseInt(process.env.PORT ?? '3000', 10);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535');
}

async function main(): Promise<void> {
  await connectMongo();
  const app = createApp();
  const server = createServer(app);

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`Received ${signal}; shutting down`);
    await new Promise<void>((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
    process.exit(0);
  };

  process.once('SIGINT', () => { void shutdown('SIGINT'); });
  process.once('SIGTERM', () => { void shutdown('SIGTERM'); });

  server.listen(port, () => {
    console.log(`Medicine reminder API listening on port ${port}`);
  });
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Server startup failed');
  process.exitCode = 1;
});
