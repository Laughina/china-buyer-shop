import ExcelJS from 'exceljs';
import { beforeEach, describe, expect, it } from 'vitest';
import { getDb } from '../src/lib/db';
import { commitImport, previewImport } from '../src/lib/excel';
import { resetDb } from './helpers';

async function workbook(rows: Array<Array<string | number>>, headers = ['Артикул', 'Название', 'Цена', 'Описание', 'Ссылки на фото']) {
  const book = new ExcelJS.Workbook();
  const sheet = book.addWorksheet('Товары');
  sheet.addRow(headers);
  for (const row of rows) sheet.addRow(row);
  const data = await book.xlsx.writeBuffer();
  return Buffer.from(data);
}

describe('импорт Excel', () => {
  beforeEach(resetDb);

  it('показывает номер строки и пишет только корректные, обновляя товар по артикулу', async () => {
    const db = getDb();
    await db.product.create({
      data: {
        article: 'MUG-350',
        slug: 'mug',
        name: 'Старое имя',
        description: 'старое',
        price: 790,
        published: false,
        searchBlob: 'mug-350 старое имя',
      },
    });

    const file = await workbook([
      ['LAMP-02', 'Ночная лампа', 990, 'Тёплый свет', ''],
      ['BAD', '', 'десять', '', ''],
      ['MUG-350', 'Термокружка 350 мл', 890, 'Новое описание', ''],
      ['LAMP-02', 'Повтор', 100, 'повтор', ''],
      ['SITE', 'Ссылка', 100, '', 'ftp://files.example/a.jpg'],
    ]);

    const preview = await previewImport(db, file);
    expect(preview.rows.map((row) => [row.row, row.action])).toEqual([
      [2, 'create'],
      [3, 'error'],
      [4, 'update'],
      [5, 'error'],
      [6, 'error'],
    ]);
    expect(preview.rows[1]?.errors.join(' ')).toMatch(/название/);
    expect(preview.rows[3]?.errors.join(' ')).toMatch(/строка 2/);
    expect(preview.rows[4]?.errors.join(' ')).toMatch(/http/);

    const result = await commitImport(db, file);
    expect(result.created).toBe(1);
    expect(result.updated).toBe(1);
    expect(result.failed.map((item) => item.row)).toEqual([3, 5, 6]);

    const lamp = await db.product.findUnique({ where: { article: 'LAMP-02' } });
    expect(lamp?.published).toBe(true);
    expect(lamp?.price).toBe(990);

    const mug = await db.product.findUnique({ where: { article: 'MUG-350' } });
    expect(mug?.name).toBe('Термокружка 350 мл');
    expect(mug?.price).toBe(890);
    expect(mug?.published).toBe(false);
  });

  it('требует столбцы шаблона', async () => {
    const file = await workbook([['A', 'B']], ['Код', 'Имя']);
    await expect(previewImport(getDb(), file)).rejects.toThrow(/столбцы/);
  });
});
