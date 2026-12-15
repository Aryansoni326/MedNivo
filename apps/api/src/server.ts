import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import { prisma, pgPool } from './lib/prisma.ts';
import { registerSseRoutes } from './lib/sseHub.ts';
import { registerAuthRoutes } from './routes/auth.routes.ts';
import { registerPharmacyRoutes } from './routes/pharmacy.routes.ts';
import { registerReservationRoutes } from './routes/reservation.routes.ts';
import { registerSaasStateRoutes } from './routes/saasState.routes.ts';
import { registerPrescriptionRoutes } from './routes/prescription.routes.ts';
import { registerFulfilmentRoutes } from './routes/fulfilment.routes.ts';
import { registerOrchestratorRoutes } from './routes/orchestrator.routes.ts';
import { registerAssistantRoutes } from './routes/assistant.routes.ts';

const API_VERSION = '1.0.0';

export function buildServer() {
  const app = Fastify({
    bodyLimit: 10 * 1024 * 1024, // 10 MB to allow up to 5 MB base64-encoded license documents
    logger: {
      level: process.env.LOG_LEVEL || 'info',
      redact: [
        'req.headers.authorization',
        'req.body.password',
        'req.body.otp',
        'req.body.refreshToken',
        'req.body.token',
        'req.body.qrToken',
        'req.body.prescriptionImage',
        'req.body.imageBase64',
      ],
    },
  });

  const allowedOrigins = (
    process.env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:3001,http://localhost:3002'
  )
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);

  app.register(helmet, {
    contentSecurityPolicy: false,
  });

  app.register(cors, {
    origin: allowedOrigins,
    credentials: true,
  });

  app.register(rateLimit, {
    max: Number(process.env.RATE_LIMIT_MAX || 240),
    timeWindow: '1 minute',
  });

  app.setErrorHandler((error: any, request, reply) => {
    const statusCode = Number(error?.statusCode) || 500;
    request.log.error({ err: error?.message || 'Unhandled error', statusCode }, 'Request error');
    if (statusCode >= 500) {
      return reply.status(500).send({
        error: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected server error occurred',
      });
    }
    return reply.status(statusCode).send({
      error: error?.code || 'REQUEST_ERROR',
      message: error?.message || 'Request failed',
    });
  });

  app.get('/health', async (_request, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return reply.status(200).send({
        status: 'ok',
        service: 'mednivo-api',
        version: API_VERSION,
        database: 'connected',
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      app.log.error({ err }, 'Database health check failed');
      return reply.status(503).send({
        status: 'degraded',
        service: 'mednivo-api',
        version: API_VERSION,
        database: 'disconnected',
        timestamp: new Date().toISOString(),
      });
    }
  });

  app.register(registerSseRoutes);
  app.register(registerAuthRoutes);
  app.register(registerPharmacyRoutes);
  app.register(registerReservationRoutes);
  app.register(registerSaasStateRoutes);
  app.register(registerPrescriptionRoutes);
  app.register(registerFulfilmentRoutes);
  app.register(registerOrchestratorRoutes);
  app.register(registerAssistantRoutes);

  return app;
}

const isMainModule =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop() || '');

if (isMainModule) {
  const port = Number(process.env.PORT || 4000);
  const host = process.env.HOST || '0.0.0.0';
  const server = buildServer();

  const shutdown = async () => {
    await server.close();
    await prisma.$disconnect();
    await pgPool.end();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  server.listen({ port, host }).catch(err => {
    server.log.error(err);
    process.exit(1);
  });
}
