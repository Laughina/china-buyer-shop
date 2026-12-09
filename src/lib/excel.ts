import { MAX_IMAGE_BYTES } from './constants';
import type { Db } from './db';
import { ImageError, newFileKey, processUpload, removeImageFiles, saveVariants } from './images';
import { allocateSlug } from './products';
import { normalizeSearch } from './text';

export type ImportRow = {
  row: number;
  article: string;
  name: string;
  price: number | null;
  description: string;
  photoLinks: string[];
  errors: string[];
  action: 'create' | 'update' | 'error';
};

const HEADERS = ['артикул', 'название', 'цена', 'описание', 'ссылки на фото'] as const;
const ARTICLE = /^[\p{L}\p{N}][\p{L}\p{N}._-]{0,39}$/u;

type WorkbookLike = {
  creator: string;
  addWorksheet(name: string): WorksheetLike;
  xlsx: {
    load(data: Buffer): Promise<unknown>;
    writeBuffer(): Promise<ArrayBuffer | Buffer>;
  };
  worksheets: WorksheetLike[];
};

type WorksheetLike = {
  columns: Array<{ header?: string; key?: string; width?: number }>;
  views: unknown;
  autoFilter: unknown;
  getRow(index: number): RowLike;
  getCell(address: string): { note?: string; value?: unknown };
  getColumn(index: number): { width: number };
  eachRow(cb: (row: RowLike, rowNumber: number) => void): void;
};

type RowLike = {
  font?: unknown;
  fill?: unknown;
  alignment?: unknown;
  height?: number;
  eachCell(cb: (cell: { value: unknown }, col: number) => void): void;
  getCell(col: number): { value: unknown };
};

async function loadExcel() {
  const mod = await import('exceljs');
  const Excel = ('default' in mod && mod.default ? mod.default : mod) as unknown as {
    Workbook: new () => WorkbookLike;
  };
  return Excel;
}

function cellText(value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value).trim();
  if (value instanceof Date) return '';
  if (typeof value === 'object') {
    const record = value as { text?: unknown; result?: unknown; richText?: Array<{ text?: string }>; hyperlink?: string };
    if (Array.isArray(record.richText)) return record.richText.map((part) => part.text ?? '').join('').trim();
    if (record.result != null) return cellText(record.result);
    if (typeof record.text === 'string' && record.text.trim()) return record.text.trim();
    if (typeof record.hyperlink === 'string') return record.hyperlink.trim();
  }
  return '';
}

function parseExcelPrice(raw: string): { price: number | null; error?: string } {
  const text = raw.replace(/\s/g, '').replace(',', '.');
  if (!text) return { price: null, error: 'не указана цена' };
  if (!/^\d+(\.0+)?$/.test(text)) return { price: null, error: 'цена должна быть целым числом рублей' };
  const price = Number(text);
  if (!Number.isInteger(price) || price < 1 || price > 10_000_000) {
    return { price: null, error: 'цена вне допустимого диапазона' };
  }
  return { price };
}

export async function buildTemplate(): Promise<Buffer> {
  const Excel = await loadExcel();
  const workbook = new Excel.Workbook();
  workbook.creator = 'Лотос';
  const sheet = workbook.addWorksheet('Товары');
  sheet.columns = [
    { header: 'Артикул', key: 'article', width: 18 },
    { header: 'Название', key: 'name', width: 36 },
    { header: 'Цена', key: 'price', width: 14 },
    { header: 'Описание', key: 'description', width: 52 },
    { header: 'Ссылки на фото', key: 'photos', width: 46 },
  ];
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: 'FFFFFFFF' }, name: 'Calibri', size: 12 };
  header.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC0362C' } };
  header.alignment = { vertical: 'middle' };
  header.height = 24;
  sheet.getCell('A1').note = 'Обязательно. По артикулу товар создаётся или обновляется.';
  sheet.getCell('C1').note = 'Целое число рублей, без копеек.';
  sheet.getCell('E1').note = 'Необязательно. Несколько ссылок через запятую или пробел.';
  sheet.views = [{ state: 'frozen', ySplit: 1 }];
  sheet.autoFilter = { from: 'A1', to: 'E1' };

  const help = workbook.addWorksheet('Подсказка');
  help.getColumn(1).width = 110;
  const lines = [
    'Как заполнять шаблон',
    'Сервер читает только первый лист «Товары».',
    'Новый артикул создаёт товар и сразу публикует его на витрине.',
    'Если артикул уже есть, обновляются название, цена и описание. Скрытый товар остаётся скрытым.',
    'Ссылки на фото можно не заполнять. Ошибочная строка не отменяет остальные.',
    'Перед записью кабинет показывает предпросмотр: что будет создано, что обновлено и какие строки с ошибкой.',
  ];
  lines.forEach((line, index) => {
    help.getCell(`A${index + 1}`).value = line;
  });
  help.getRow(1).font = { bold: true, size: 14 };

  const data = await workbook.xlsx.writeBuffer();
  if (Buffer.isBuffer(data)) return data;
  return Buffer.from(new Uint8Array(data));
}

export async function parseWorkbook(buffer: Buffer, knownArticles: Set<string>): Promise<ImportRow[]> {
  const Excel = await loadExcel();
  const workbook = new Excel.Workbook();
  try {
    await workbook.xlsx.load(buffer);
  } catch {
    throw new Error('Не удалось прочитать файл. Нужен шаблон Excel (.xlsx).');
  }
  const sheet = workbook.worksheets[0];
  if (!sheet) throw new Error('В файле нет листа');

  const headerMap = new Map<string, number>();
  sheet.getRow(1).eachCell((cell, col) => {
    headerMap.set(cellText(cell.value).toLocaleLowerCase('ru-RU'), col);
  });
  const columns = HEADERS.map((name) => {
    const col = headerMap.get(name);
    if (!col) {
      throw new Error('В первой строке должны быть столбцы: Артикул, Название, Цена, Описание, Ссылки на фото.');
    }
    return col;
  });

  const rows: ImportRow[] = [];
  const seen = new Map<string, number>();
  sheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) return;
    const article = cellText(row.getCell(columns[0] ?? 1).value);
    const name = cellText(row.getCell(columns[1] ?? 2).value).replace(/\s+/g, ' ');
    const priceRaw = cellText(row.getCell(columns[2] ?? 3).value);
    const description = cellText(row.getCell(columns[3] ?? 4).value);
    const photosRaw = cellText(row.getCell(columns[4] ?? 5).value);
    if (!article && !name && !priceRaw && !description && !photosRaw) return;

    const errors: string[] = [];
    if (!ARTICLE.test(article)) errors.push('артикул: 1–40 символов, без пробелов');
    if (name.length < 2 || name.length > 160) errors.push('название — от 2 до 160 символов');
    if (description.length > 5000) errors.push('описание длиннее 5000 символов');
    const price = parseExcelPrice(priceRaw);
    if (price.error) errors.push(price.error);

    const photoLinks = photosRaw
      .split(/[\s,;]+/)
      .map((part) => part.trim())
      .filter(Boolean);
    if (photoLinks.length > 6) errors.push('не больше 6 ссылок на фото');
    for (const link of photoLinks) {
      if (!/^https?:\/\//i.test(link) || link.length > 1000) {
        errors.push(`ссылка на фото должна начинаться с http:// или https:// (${link.slice(0, 60)})`);
      }
    }

    if (article) {
      const previous = seen.get(article);
      if (previous) errors.push(`артикул повторяется в файле (строка ${previous})`);
      seen.set(article, rowNumber);
    }

    rows.push({
      row: rowNumber,
      article,
      name,
      price: price.price,
      description,
      photoLinks,
      errors,
      action: errors.length ? 'error' : knownArticles.has(article) ? 'update' : 'create',
    });
  });
  return rows;
}

export async function previewImport(db: Db, buffer: Buffer) {
  const products = await db.product.findMany({ select: { article: true } });
  const rows = await parseWorkbook(buffer, new Set(products.map((product) => product.article)));
  return {
    rows,
    valid: rows.filter((row) => row.action !== 'error').length,
    invalid: rows.filter((row) => row.action === 'error').length,
  };
}

async function downloadImage(url: string): Promise<Buffer> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new ImageError('некорректная ссылка на фото');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new ImageError('ссылка на фото должна начинаться с http:// или https://');
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(url, { signal: controller.signal, redirect: 'follow' });
    if (!response.ok) throw new ImageError(`фото не скачалось (HTTP ${response.status})`);
    const length = Number(response.headers.get('content-length') || 0);
    if (length > MAX_IMAGE_BYTES) throw new ImageError('фото больше 5 МБ');
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length > MAX_IMAGE_BYTES) throw new ImageError('фото больше 5 МБ');
    return buffer;
  } catch (error) {
    if (error instanceof ImageError) throw error;
    throw new ImageError('не удалось скачать фото');
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Пишет только корректные строки. Номер строки в ошибке — номер в Excel, вместе с шапкой.
 * Фото скачиваются до транзакции: если ссылка битая, название и цена этой строки не меняются.
 */
export async function commitImport(db: Db, buffer: Buffer) {
  const products = await db.product.findMany({ select: { article: true } });
  const known = new Set(products.map((product) => product.article));
  const rows = await parseWorkbook(buffer, known);
  let created = 0;
  let updated = 0;
  const failed: { row: number; message: string }[] = [];

  for (const row of rows) {
    if (row.action === 'error' || row.price == null) {
      failed.push({ row: row.row, message: row.errors.join('; ') || 'строка не импортирована' });
      continue;
    }
    const files: string[] = [];
    try {
      for (const link of row.photoLinks) {
        const downloaded = await downloadImage(link);
        const processed = await processUpload(downloaded);
        const fileKey = newFileKey();
        await saveVariants(fileKey, processed);
        files.push(fileKey);
      }
      const isUpdate = known.has(row.article);
      await db.$transaction(async (tx) => {
        const existing = await tx.product.findUnique({ where: { article: row.article } });
        let productId: number;
        if (existing) {
          await tx.product.update({
            where: { id: existing.id },
            data: {
              name: row.name,
              description: row.description,
              price: row.price ?? existing.price,
              searchBlob: normalizeSearch(`${row.article} ${row.name}`),
            },
          });
          productId = existing.id;
        } else {
          const product = await tx.product.create({
            data: {
              article: row.article,
              slug: await allocateSlug(tx, row.name),
              name: row.name,
              description: row.description,
              price: row.price ?? 0,
              published: true,
              searchBlob: normalizeSearch(`${row.article} ${row.name}`),
            },
          });
          productId = product.id;
        }
        const coverCount = await tx.productImage.count({ where: { productId, isCover: true } });
        let sortOrder = await tx.productImage.count({ where: { productId } });
        for (let index = 0; index < files.length; index += 1) {
          const fileKey = files[index];
          if (!fileKey) continue;
          await tx.productImage.create({
            data: {
              productId,
              fileKey,
              isCover: coverCount === 0 && index === 0,
              sortOrder,
            },
          });
          sortOrder += 1;
        }
      });
      if (isUpdate) updated += 1;
      else {
        created += 1;
        known.add(row.article);
      }
    } catch (error) {
      for (const fileKey of files) removeImageFiles(fileKey);
      const message = error instanceof Error ? error.message : 'не удалось записать строку';
      failed.push({ row: row.row, message });
    }
  }

  return { created, updated, failed };
}
