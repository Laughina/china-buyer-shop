import { postDelivery, resetDb } from './helpers';
import { spawn, type ChildProcess } from 'node:child_process';
import { openSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { chromium, type Browser, type Page } from 'playwright-core';

const SERVER_LOG = '/tmp/lotus-drawer-dev.log';

const PORT = 4488;

function freePort(port: number) {
  return new Promise<boolean>((resolve) => {
    const probe = createServer();
    probe.once('error', () => resolve(false));
    probe.listen(port, '127.0.0.1', () => probe.close(() => resolve(true)));
  });
}

async function waitForServer(url: string) {
  const started = Date.now();
  let last = 'нет попыток';
  while (Date.now() - started < 40_000) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(2500) });
      last = `HTTP ${response.status}`;
      if (response.ok) return;
    } catch (error) {
      last = error instanceof Error ? error.message : String(error);
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  const log = readFileSync(SERVER_LOG, 'utf8').slice(-2000);
  throw new Error(`Сервер витрины не ответил (${last})\n${log}`);
}

async function launchChrome() {
  const candidates = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium'].filter(Boolean) as string[];
  for (const executablePath of candidates) {
    try {
      return await chromium.launch({ executablePath, headless: true, args: ['--no-sandbox'] });
    } catch {
      // Следующий путь.
    }
  }
  return chromium.launch({ channel: 'chrome', headless: true });
}

async function expectDrawerFillsScreen(page: Page) {
  const button = page.getByRole('button', { name: /Корзина/ });
  // Клик по SSR-кнопке до гидрации острова теряется: ждём, пока React повесит обработчик.
  await page.waitForFunction(() => {
    const node = document.querySelector('.cart-button');
    return Boolean(node && Object.keys(node).some((key) => key.startsWith('__react')));
  });
  await button.click({ timeout: 8000 });
  const drawer = page.locator('.drawer');
  await drawer.waitFor({ state: 'visible', timeout: 8000 });
  const box = await drawer.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(viewport).not.toBeNull();
  if (!box || !viewport) return;
  expect(Math.abs(box.height - viewport.height)).toBeLessThan(48);
  const onTop = await page.evaluate(() => {
    const hit = document.elementFromPoint(window.innerWidth - 24, Math.floor(window.innerHeight / 2));
    const drawerNode = document.querySelector('.drawer');
    return Boolean(hit && drawerNode && (hit === drawerNode || drawerNode.contains(hit)));
  });
  expect(onTop).toBe(true);
  const trappedInHeader = await page.evaluate(() => Boolean(document.querySelector('header .drawer')));
  expect(trappedInHeader).toBe(false);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.drawer', { state: 'detached', timeout: 8000 });
  expect(await button.evaluate((element) => element === document.activeElement)).toBe(true);
}

describe('панель корзины на весь экран', () => {
  let server: ChildProcess | undefined;
  let browser: Browser | undefined;
  let page: Page | undefined;

  beforeAll(async () => {
    if (!(await freePort(PORT))) throw new Error(`Порт ${PORT} занят`);
    const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    const logFd = openSync(SERVER_LOG, 'w');
    // Vitest ставит VITEST=true, и с этой переменной dev-сервер Astro не вешает маршруты.
    const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'development' };
    for (const key of Object.keys(env)) {
      if (key.startsWith('VITEST')) delete env[key];
    }
    server = spawn(command, ['astro', 'dev', '--force', '--host', '127.0.0.1', '--port', String(PORT)], {
      cwd: process.cwd(),
      env,
      detached: process.platform !== 'win32',
      stdio: ['ignore', logFd, logFd],
    });
    await waitForServer(`http://127.0.0.1:${PORT}/`);
    browser = await launchChrome();
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    page = await context.newPage();
    await page.goto(`http://127.0.0.1:${PORT}/`);
    await page.evaluate(() => {
      localStorage.setItem(
        'lotus-cart',
        JSON.stringify([
          { productId: 1, article: 'MUG-350', name: 'Термокружка 350 мл', price: 790, quantity: 3, image: null },
        ]),
      );
    });
    await page.reload();
  }, 60_000);

  afterAll(async () => {
    await page?.close();
    await browser?.close();
    if (server?.pid && process.platform !== 'win32') {
      try {
        process.kill(-server.pid, 'SIGTERM');
      } catch {
        server.kill('SIGTERM');
      }
    } else {
      server?.kill('SIGTERM');
    }
  });

  it('на широком экране панель высотой с окно и лежит поверх страницы', async () => {
    if (!page) throw new Error('нет страницы');
    await expectDrawerFillsScreen(page);
  });

  it('после перехода по ссылке и на узком экране панель тоже на всю высоту', async () => {
    if (!page) throw new Error('нет страницы');
    await page.getByRole('link', { name: /Статус/ }).click();
    await page.waitForURL(/\/order/);
    await page.setViewportSize({ width: 390, height: 844 });
    await expectDrawerFillsScreen(page);
  });

  it('на экране 360 px длинное название помещается рядом с кнопкой удаления', async () => {
    if (!page) throw new Error('нет страницы');
    const name = 'Настольный USB-вентилятор с регулируемой подставкой';
    await page.setViewportSize({ width: 360, height: 800 });
    await page.evaluate((name) => {
      localStorage.setItem('lotus-cart', JSON.stringify([
        { productId: 1, article: 'USB', name, price: 490, quantity: 1, image: null },
      ]));
      window.dispatchEvent(new Event('lotus-cart'));
    }, name);
    await page.getByRole('button', { name: /Корзина/ }).click();
    const drawer = page.getByRole('dialog', { name: 'Корзина' });
    const remove = drawer.getByRole('button', { name: `Удалить из корзины: ${name}` });
    const titleBox = await drawer.getByText(name, { exact: true }).boundingBox();
    const iconBox = await remove.boundingBox();
    if (!titleBox || !iconBox) throw new Error('Строка товара не видна');
    expect(titleBox.x + titleBox.width).toBeLessThan(iconBox.x);
    expect(iconBox.width).toBe(44);
    expect(iconBox.x + iconBox.width).toBeLessThanOrEqual(360);
    await remove.click();
    await drawer.getByText('Пока пусто.', { exact: false }).waitFor();
    await page.keyboard.press('Escape');
  });

  it('синхронизирует оформление с панелью и другой вкладкой при редактировании количества', async () => {
    if (!page) throw new Error('нет страницы');
    const base = `http://127.0.0.1:${PORT}`;
    await resetDb();
    await postDelivery();
    await page.goto(base + '/checkout');
    await page.evaluate(() => {
      localStorage.setItem('lotus-cart', JSON.stringify([
        { productId: 1, article: 'MUG-350', name: 'Кружка', price: 790, quantity: 1, image: null },
        { productId: 2, article: 'FAN-USB', name: 'Вентилятор', price: 490, quantity: 1, image: null },
      ]));
      window.dispatchEvent(new Event('lotus-cart'));
    });
    await page.getByRole('button', { name: /Заказать на 1\s280/ }).waitFor();
    await page.getByRole('button', { name: /Корзина/ }).click();
    const drawer = page.getByRole('dialog');
    await drawer.getByRole('button', { name: 'Удалить из корзины: Кружка' }).click();
    await drawer.getByRole('button', { name: 'Закрыть' }).click();
    await page.getByRole('button', { name: /Заказать на 490/ }).waitFor();
    expect(await page.locator('.purchase-items').getByText('Кружка').count()).toBe(0);

    const cart = await page.context().newPage();
    try {
      await cart.goto(base + '/cart');
      const quantity = cart.getByLabel('Количество: Вентилятор');
      await quantity.fill('');
      await quantity.blur();
      expect(await quantity.inputValue()).toBe('1');
      await quantity.fill('3');
      await quantity.press('Enter');
      await page.getByRole('button', { name: /Заказать на 1\s470/ }).waitFor();
      expect(await quantity.inputValue()).toBe('3');
      await cart.getByRole('button', { name: 'Удалить из корзины: Вентилятор' }).click();
      await page.getByRole('heading', { name: 'Корзина пуста' }).waitFor();
    } finally {
      await cart.close();
    }
  });
});
