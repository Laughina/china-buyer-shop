import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const envPath = path.join(root, '.env');

if (!fs.existsSync(envPath)) {
  const secret = crypto.randomBytes(24).toString('hex');
  const body = [
    '# Создано командой npm run setup. Файл не коммитится.',
    'DATABASE_URL="file:../data/shop.db"',
    `SESSION_SECRET="${secret}"`,
    '',
  ].join('\n');
  fs.writeFileSync(envPath, body, 'utf8');
}

fs.mkdirSync(path.join(root, 'data', 'uploads'), { recursive: true });
fs.mkdirSync(path.join(root, 'data', 'imports'), { recursive: true });
