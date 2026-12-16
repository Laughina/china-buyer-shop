import fs from 'node:fs';
import path from 'node:path';
import { hasCatalogPhoto, catalogFileKey } from '../src/lib/catalog-photos';

// tsx не подхватывает .env сам, а Prisma читает DATABASE_URL в момент первого запроса.
function loadEnv() {
  const envPath = path.join(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq < 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnv();

type SeedProduct = {
  article: string;
  name: string;
  price: number;
  description: string;
  category: string;
  published: boolean;
};

const products: SeedProduct[] = [
  { article: 'EAR-MINI', name: 'Беспроводные наушники Mini', price: 1290, category: 'Электроника', published: true, description: 'Компактный кейс и посадка, которая не давит. Байер привозит проверенную партию, не витринный образец.' },
  { article: 'LAMP-01', name: 'Настольная LED-лампа', price: 1590, category: 'Дом', published: true, description: 'Три режима света и гибкая ножка. Удобно для стола в общежитии и для вечерней работы.' },
  { article: 'ORG-CBL', name: 'Органайзер для кабелей', price: 390, category: 'Аксессуары', published: true, description: 'Держит зарядки и наушники в одном пенале. Мелочь, которую обычно ищут по фото в переписке.' },
  { article: 'HOLD-CAR', name: 'Держатель телефона в авто', price: 450, category: 'Аксессуары', published: true, description: 'Крепится на решётку вентиляции. Телефон остаётся на уровне глаз и не перекрывает панель.' },
  { article: 'PB-20K', name: 'Повербанк 20000 мА·ч', price: 2190, category: 'Электроника', published: true, description: 'Два выхода и индикатор заряда. Хватает на несколько полных зарядок телефона в дороге.' },
  { article: 'HUM-300', name: 'Увлажнитель воздуха 300 мл', price: 1890, category: 'Дом', published: true, description: 'Тихий ночной режим и автоотключение без воды. Небольшой, ставится на тумбу.' },
  { article: 'SCALE-5', name: 'Кухонные весы', price: 690, category: 'Кухня', published: true, description: 'Шаг 1 грамм и плоская платформа. Помещаются в ящик, когда не нужны.' },
  { article: 'ICE-6', name: 'Форма для льда, 6 ячеек', price: 290, category: 'Кухня', published: true, description: 'Мягкий силикон, лёд вынимается без воды. Можно мыть в посудомойке.' },
  { article: 'BAG-20', name: 'Рюкзак городской 20 л', price: 2490, category: 'Аксессуары', published: true, description: 'Отделение под ноутбук 14 дюймов и карман для бутылки. Ткань держит форму.' },
  { article: 'TOOL-24', name: 'Набор отвёрток, 24 предмета', price: 890, category: 'Инструменты', published: true, description: 'Биты в футляре, хватает на мелкий ремонт дома и на сборку мебели.' },
  { article: 'LED-5M', name: 'Светодиодная лента 5 м', price: 590, category: 'Дом', published: true, description: 'Самоклеящаяся основа и блок питания в комплекте. Тёплый белый свет.' },
  { article: 'MOUSE-W', name: 'Мышь беспроводная тихая', price: 790, category: 'Электроника', published: true, description: 'Тихие кнопки и приёмник, который прячется в корпус. Работает от одной батарейки.' },
  { article: 'KEY-MINI', name: 'Клавиатура компактная', price: 1890, category: 'Электроника', published: true, description: 'Короткий ход клавиш и раскладка без цифрового блока. Провод в комплекте.' },
  { article: 'SLEEVE-14', name: 'Чехол для ноутбука 14 дюймов', price: 990, category: 'Аксессуары', published: true, description: 'Мягкая подкладка и жёсткий край. Помещается в городской рюкзак.' },
  { article: 'BOTTLE-750', name: 'Бутылка для воды 750 мл', price: 540, category: 'Кухня', published: true, description: 'Плотная крышка и мерная шкала. Не пахнет пластиком после промывки.' },
  { article: 'MASS-G', name: 'Массажный пистолет', price: 3290, category: 'Инструменты', published: true, description: 'Четыре насадки и кейс. Скорость переключается одной кнопкой.' },
  { article: 'MOON-L', name: 'Ночник «Луна»', price: 690, category: 'Дом', published: true, description: 'Мягкий свет, который не мешает спать. Питание от USB.' },
  { article: 'BRUSH-12', name: 'Набор кистей для макияжа', price: 450, category: 'Красота', published: true, description: 'Двенадцать кистей в пенале. Ворс мягкий, ручки не красятся.' },
  { article: 'MIRROR-LED', name: 'Зеркало с подсветкой', price: 1190, category: 'Дом', published: true, description: 'Круглое зеркало на подставке. Свет ровный, без жёлтого пятна в центре.' },
  { article: 'PAD-XL', name: 'Коврик для мыши XL', price: 590, category: 'Электроника', published: true, description: 'Закрывает стол под клавиатуру и мышь. Край прошит, углы не задираются.' },
  { article: 'GAN-65', name: 'Зарядка GaN 65 Вт', price: 1590, category: 'Электроника', published: true, description: 'Компактный блок на ноутбук и телефон. Два порта, кабель в комплекте.' },
  { article: 'FOOD-3', name: 'Контейнеры для еды, 3 шт.', price: 640, category: 'Кухня', published: true, description: 'Разные объёмы, крышки с уплотнителем. Можно греть без крышки.' },
  { article: 'FAN-USB', name: 'Настольный USB-вентилятор', price: 490, category: 'Аксессуары', published: true, description: 'Два режима и тихий мотор. Стоит устойчиво и не занимает полстола.' },
  {
    article: 'MUG-350',
    name: 'Термокружка 350 мл',
    price: 790,
    category: 'Кухня',
    published: true,
    description: 'Двойные стенки, крышка с клапаном. Держит тепло около четырёх часов. Объём 350 мл — удобно брать с собой.',
  },
  { article: 'CLOCK-RED', name: 'Будильник настольный', price: 850, category: 'Дом', published: true, description: 'Красный будильник с крупными цифрами и двумя звонками. Для тумбочки или рабочего стола.' },
  { article: 'HAIR-OVAL', name: 'Щётка для волос овальная', price: 490, category: 'Красота', published: true, description: 'Щётка с ручкой и металлическими зубчиками на мягком основании для ежедневного расчёсывания.' },
  { article: 'METER-D', name: 'Мультиметр цифровой', price: 1190, category: 'Инструменты', published: true, description: 'Портативный измерительный прибор с дисплеем, поворотным переключателем и парой щупов.' },
  { article: 'PRESS-STEEL', name: 'Френч-пресс из нержавеющей стали', price: 1390, category: 'Кухня', published: true, description: 'Металлический корпус, ручка и поршень с фильтром. Для заваривания молотого кофе и листового чая.' },
  { article: 'FLASH-32', name: 'Флешка USB 3.0, 32 ГБ', price: 590, category: 'Аксессуары', published: true, description: 'USB-накопитель для переноса документов, фотографий и других файлов между компьютерами.' },
  { article: 'HUB-4', name: 'USB-хаб на 4 порта', price: 690, category: 'Аксессуары', published: true, description: 'Разветвитель для подключения мыши, клавиатуры и другой периферии к одному USB-порту ПК.' },
  { article: 'MIC-USB', name: 'Настольный USB-микрофон', price: 2490, category: 'Электроника', published: true, description: 'Микрофон на настольной подставке для видеозвонков, стримов и записи голоса на компьютере.' },
  { article: 'SOUND-USB', name: 'Компьютерные USB-колонки', price: 1590, category: 'Электроника', published: true, description: 'Пара компактных колонок для ПК. Ставятся по бокам монитора и подключаются по USB.' },
  {
    article: 'PROJ-POCKET',
    name: 'Карманный проектор',
    price: 4590,
    published: false,
    category: 'Электроника',
    description: 'Черновик: карточка ещё не на витрине. Покупатель не должен видеть её по прямой ссылке.',
  },
];

function emptyDir(dir: string) {
  fs.mkdirSync(dir, { recursive: true });
  for (const name of fs.readdirSync(dir)) {
    fs.rmSync(path.join(dir, name), { recursive: true, force: true });
  }
}

async function main() {
  const full = process.argv.includes('--full');
  const catalog = full ? products : products.filter((item) => item.article !== 'MUG-350');
  const { getDb } = await import('../src/lib/db');
  const { hashPassword } = await import('../src/lib/passwords');
  const { placeOrder } = await import('../src/lib/orders');
  const { normalizeSearch } = await import('../src/lib/text');
  const { allocateSlug } = await import('../src/lib/products');

  const db = getDb();
  emptyDir(path.join(process.cwd(), 'data', 'uploads'));

  await db.orderItem.deleteMany();
  await db.order.deleteMany();
  await db.productImage.deleteMany();
  await db.product.deleteMany();
  await db.user.deleteMany();
  try {
    await db.$executeRawUnsafe('DELETE FROM sqlite_sequence');
  } catch {
    // Свежая база ещё без счётчиков автоинкремента.
  }

  await db.user.create({
    data: {
      email: 'admin@example.com',
      name: 'Алексей Байер',
      role: 'admin',
      passwordHash: hashPassword('admin123'),
    },
  });
  await db.user.create({
    data: {
      email: 'operator@example.com',
      name: 'Марина Операторова',
      role: 'operator',
      passwordHash: hashPassword('operator123'),
    },
  });

  for (const item of catalog) {
    const product = await db.product.create({
      data: {
        article: item.article,
        slug: await allocateSlug(db, item.name),
        name: item.name,
        description: item.description,
        price: item.price,
        category: item.category,
        published: item.published,
        searchBlob: normalizeSearch(`${item.article} ${item.name} ${item.category}`),
      },
    });
    if (hasCatalogPhoto(item.article)) {
      const fileKey = catalogFileKey(item.article);
      await db.productImage.create({
        data: { productId: product.id, fileKey, isCover: true, sortOrder: 0 },
      });
    }
  }

  const createdIds: number[] = [];
  if (full) {
    const mug = await db.product.findUniqueOrThrow({ where: { article: 'MUG-350' } });
    const first = await placeOrder(db, {
      name: 'Иван Петров',
      contact: 'buyer@example.com',
      items: [{ productId: mug.id, quantity: 2, expectedPrice: 790 }],
    });
    if (!first.ok) {
      const message = 'error' in first ? first.error : 'Нужно подтверждение цены';
      throw new Error(message);
    }
    createdIds.push(first.id);
  }

  const others = [
    ['Мария Соколова', 'maria@example.com', 'EAR-MINI', 1],
    ['Олег Ким', 'oleg@example.com', 'LAMP-01', 1],
    ['Нина Орлова', 'nina@example.com', 'PB-20K', 1],
    ['Павел Егоров', 'pavel@example.com', 'BAG-20', 1],
    ['Светлана Ли', 'sveta@example.com', 'GAN-65', 1],
    ['Игорь Новиков', 'igor@example.com', 'MOUSE-W', 2],
    ['Алина Ветрова', 'alina@example.com', 'MIRROR-LED', 1],
    ['Денис Пак', 'denis@example.com', 'FAN-USB', 1],
    ['Катя Морозова', 'katya@example.com', 'FOOD-3', 2],
  ] as const;

  for (const [name, contact, article, quantity] of others) {
    const product = await db.product.findUniqueOrThrow({ where: { article } });
    const placed = await placeOrder(db, {
      name,
      contact,
      items: [{ productId: product.id, quantity, expectedPrice: product.price }],
    });
    if (!placed.ok) {
      const message = 'error' in placed ? placed.error : 'Нужно подтверждение цены';
      throw new Error(message);
    }
    createdIds.push(placed.id);
  }

  for (let index = 0; index < createdIds.length; index += 1) {
    const id = createdIds[index];
    if (!id) continue;
    const status = index >= createdIds.length - 2 ? 'progress' : 'done';
    await db.order.update({
      where: { id },
      data: {
        status,
        createdAt: new Date(Date.now() - (createdIds.length - index) * 24 * 60 * 60 * 1000),
      },
    });
  }

  console.log(full ? 'Полные демо-данные готовы.' : 'Каталог готов. Термокружку для защиты создают на месте.');
  console.log('Администратор: admin@example.com / admin123');
  console.log('Оператор: operator@example.com / operator123');
  if (full && createdIds[0]) {
    const demo = await db.order.findUniqueOrThrow({ where: { id: createdIds[0] } });
    console.log(`Термокружка 350 мл — 790 ₽, артикул MUG-350.`);
    console.log(`Учебный заказ ${demo.number}: 2 × 790 ₽ = ${demo.total} ₽, статус «Выполнен».`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    const { getDb } = await import('../src/lib/db');
    await getDb().$disconnect();
  });
