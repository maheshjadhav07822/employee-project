const express = require('express');
const pino = require('pino');
const pinoHttp = require('pino-http');
const mysql = require('mysql2/promise');
const client = require('prom-client');

const logger = pino({
  level: process.env.NODE_ENV === 'test' ? 'silent' : process.env.LOG_LEVEL || 'info',
  redact: ['req.headers.authorization']
});

const dbConfig = () => ({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME
});

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const wrap = (fn) => (req, res, next) => fn(req, res, next).catch(next);

function required(name) {
  if (!process.env[name]) throw new Error(`${name} is not set`);
  return process.env[name];
}

function createService(pool, routes) {
  const app = express();
  const registry = new client.Registry();
  client.collectDefaultMetrics({ register: registry });
  const duration = new client.Histogram({
    name: 'http_request_duration_seconds',
    help: 'HTTP request duration',
    labelNames: ['method', 'route', 'status'],
    registers: [registry]
  });

  app.disable('x-powered-by');
  app.use((req, res, next) => {
    const end = duration.startTimer();
    res.on('finish', () => end({
      method: req.method,
      route: req.route ? req.route.path : 'unmatched',
      status: res.statusCode
    }));
    next();
  });
  app.use(pinoHttp({ logger }));
  app.use(express.json({ limit: '10kb' }));

  app.get('/live', (req, res) => res.json({ status: 'ok' }));
  app.get('/health', async (req, res) => {
    try {
      await pool.query('SELECT 1');
      res.json({ status: 'ok' });
    } catch (err) {
      res.status(503).json({ status: 'database down' });
    }
  });
  app.get('/metrics', wrap(async (req, res) => {
    res.type(registry.contentType).send(await registry.metrics());
  }));

  routes(app);

  app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
  app.use((err, req, res, next) => {
    const status = err.code === 'ER_DUP_ENTRY' ? 409 : err.status || 500;
    if (status >= 500) req.log.error({ err }, 'request failed');
    const error = status === 409 ? 'Already exists' : status >= 500 ? 'Internal server error' : err.message;
    res.status(status).json({ error });
  });
  return app;
}

function start(createApp) {
  required('JWT_SECRET');
  const pool = mysql.createPool({ ...dbConfig(), connectionLimit: 10 });
  const server = createApp(pool).listen(Number(process.env.PORT || 3000), () => logger.info('server started'));
  for (const signal of ['SIGTERM', 'SIGINT']) process.once(signal, () => {
    server.close(async () => { await pool.end(); process.exit(0); });
    setTimeout(() => process.exit(1), 10000).unref();
  });
}

module.exports = { mysql, dbConfig, HttpError, wrap, required, createService, start };
