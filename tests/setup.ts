import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dataDir = path.join(root, 'data');
fs.mkdirSync(dataDir, { recursive: true });

process.env.DATABASE_URL = 'file:../data/test.db';
process.env.SESSION_SECRET = 'test-session-secret-key';
process.env.UPLOAD_DIR = path.join(dataDir, 'test-uploads');
fs.mkdirSync(process.env.UPLOAD_DIR, { recursive: true });

const dbFile = path.join(dataDir, 'test.db');
const schemaTime = fs.statSync(path.join(root, 'prisma', 'schema.prisma')).mtimeMs.toString();
const flag = path.join(dataDir, '.test-schema');
const ready = fs.existsSync(flag) && fs.readFileSync(flag, 'utf8') === schemaTime && fs.existsSync(dbFile);

if (!ready) {
  execSync('npx prisma db push --skip-generate --accept-data-loss', {
    stdio: 'inherit',
    env: process.env,
    cwd: root,
  });
  fs.writeFileSync(flag, schemaTime);
}
