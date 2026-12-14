import express from 'express';
import session from 'express-session';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const SEED_PATH = path.join(__dirname, 'seed-data.json');

const PORT = Number(process.env.PORT || 3000);
const AUTH_EMAIL = (
  process.env.AUTH_EMAIL || 'moyrampur420@gmail.com'
)
  .trim()
  .toLowerCase();
const AUTH_PASSWORD = process.env.AUTH_PASSWORD || 'Surman@7052';
const SECRET_FILE = path.join(__dirname, '.session-secret');

function resolveSessionSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  try {
    if (fs.existsSync(SECRET_FILE)) {
      const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
      if (existing) return existing;
    }
  } catch {
    // fall through and create a new one
  }
  const generated = crypto.randomBytes(32).toString('hex');
  try {
    fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
  } catch {
    // ephemeral secret if the filesystem is read-only
  }
  return generated;
}

const SESSION_SECRET = resolveSessionSecret();

function requireEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env: ${name}`);
  return value;
}

async function createPool() {
  const host = process.env.DB_HOST || '127.0.0.1';
  const port = Number(process.env.DB_PORT || 3306);
  const user = requireEnv('DB_USER');
  const password = requireEnv('DB_PASSWORD');
  const database = requireEnv('DB_NAME');
  const pool = mysql.createPool({
    host,
    port,
    user,
    password,
    database,
    waitForConnections: true,
    connectionLimit: 5,
    namedPlaceholders: true,
  });
  await pool.query('SELECT 1');
  return pool;
}

async function ensureSchema(pool) {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
  await pool.query(`
    CREATE TABLE IF NOT EXISTS app_state (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      user_id INT UNSIGNED NOT NULL UNIQUE,
      payload LONGTEXT NOT NULL,
      updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      CONSTRAINT fk_app_state_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `);
}

async function ensureUser(pool) {
  if (!AUTH_EMAIL || !AUTH_PASSWORD) {
    throw new Error('AUTH_EMAIL and AUTH_PASSWORD must be set');
  }
  const [rows] = await pool.query('SELECT id, email FROM users WHERE email = :email', {
    email: AUTH_EMAIL,
  });
  const hash = await bcrypt.hash(AUTH_PASSWORD, 12);
  if (rows.length === 0) {
    const [result] = await pool.query(
      'INSERT INTO users (email, password_hash) VALUES (:email, :hash)',
      { email: AUTH_EMAIL, hash },
    );
    return Number(result.insertId);
  }
  await pool.query('UPDATE users SET password_hash = :hash WHERE email = :email', {
    email: AUTH_EMAIL,
    hash,
  });
  return Number(rows[0].id);
}

async function ensureSeed(pool, userId) {
  const [rows] = await pool.query('SELECT id FROM app_state WHERE user_id = :userId', {
    userId,
  });
  if (rows.length > 0) return;
  if (!fs.existsSync(SEED_PATH)) {
    console.warn('No seed-data.json found; starting with empty payload');
    await pool.query(
      'INSERT INTO app_state (user_id, payload) VALUES (:userId, :payload)',
      { userId, payload: '{}' },
    );
    return;
  }
  const raw = fs.readFileSync(SEED_PATH, 'utf8');
  JSON.parse(raw); // validate
  await pool.query(
    'INSERT INTO app_state (user_id, payload) VALUES (:userId, :payload)',
    { userId, payload: raw },
  );
  console.log('Seeded app_state from seed-data.json');
}

function requireAuth(req, res, next) {
  if (req.session?.userId) return next();
  return res.status(401).json({ error: 'Unauthorized' });
}

async function main() {
  const pool = await createPool();
  await ensureSchema(pool);
  const userId = await ensureUser(pool);
  await ensureSeed(pool, userId);

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '25mb' }));
  app.use(
    session({
      name: 'focus.sid',
      secret: SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60 * 24 * 30,
      },
    }),
  );

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/me', (req, res) => {
    if (!req.session?.userId) {
      return res.status(401).json({ authenticated: false });
    }
    return res.json({
      authenticated: true,
      email: req.session.email,
    });
  });

  app.post('/api/login', async (req, res) => {
    try {
      const email = String(req.body?.email || '')
        .trim()
        .toLowerCase();
      const password = String(req.body?.password || '');
      if (!email || !password) {
        return res.status(400).json({ error: 'Email and password required' });
      }
      const [rows] = await pool.query(
        'SELECT id, email, password_hash FROM users WHERE email = :email LIMIT 1',
        { email },
      );
      if (!rows.length) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      const user = rows[0];
      const ok = await bcrypt.compare(password, user.password_hash);
      if (!ok) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      req.session.userId = user.id;
      req.session.email = user.email;
      return res.json({ authenticated: true, email: user.email });
    } catch (err) {
      console.error('login failed', err);
      return res.status(500).json({ error: 'Login failed' });
    }
  });

  app.post('/api/logout', (req, res) => {
    req.session.destroy(() => {
      res.clearCookie('focus.sid');
      res.json({ ok: true });
    });
  });

  app.get('/api/data', requireAuth, async (req, res) => {
    try {
      const [rows] = await pool.query(
        'SELECT payload FROM app_state WHERE user_id = :userId LIMIT 1',
        { userId: req.session.userId },
      );
      if (!rows.length) {
        return res.json({});
      }
      return res.json(JSON.parse(rows[0].payload));
    } catch (err) {
      console.error('get data failed', err);
      return res.status(500).json({ error: 'Failed to load data' });
    }
  });

  app.put('/api/data', requireAuth, async (req, res) => {
    try {
      const payload = JSON.stringify(req.body ?? {});
      await pool.query(
        `INSERT INTO app_state (user_id, payload)
         VALUES (:userId, :payload)
         ON DUPLICATE KEY UPDATE payload = VALUES(payload)`,
        { userId: req.session.userId, payload },
      );
      return res.json({ ok: true });
    } catch (err) {
      console.error('save data failed', err);
      return res.status(500).json({ error: 'Failed to save data' });
    }
  });

  if (fs.existsSync(DIST)) {
    app.use(express.static(DIST));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(path.join(DIST, 'index.html'));
    });
  }

  app.listen(PORT, () => {
    console.log(`Time Focus listening on ${PORT}`);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
