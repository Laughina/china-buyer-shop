-- Заполняем только пустые карточки исходного каталога. Загрузки байера остаются на месте.
WITH catalog(article, name) AS (
  VALUES
    ('PB-20K', 'Повербанк 20000 мА·ч'),
    ('GAN-65', 'Зарядка GaN 65 Вт'),
    ('KEY-MINI', 'Клавиатура компактная'),
    ('PAD-XL', 'Коврик для мыши XL'),
    ('HOLD-CAR', 'Держатель телефона в авто'),
    ('ORG-CBL', 'Органайзер для кабелей'),
    ('BAG-20', 'Рюкзак городской 20 л'),
    ('SLEEVE-14', 'Чехол для ноутбука 14 дюймов'),
    ('FAN-USB', 'Настольный USB-вентилятор'),
    ('LAMP-01', 'Настольная LED-лампа'),
    ('MOON-L', 'Ночник «Луна»'),
    ('LED-5M', 'Светодиодная лента 5 м'),
    ('SCALE-5', 'Кухонные весы'),
    ('ICE-6', 'Форма для льда, 6 ячеек'),
    ('FOOD-3', 'Контейнеры для еды, 3 шт.'),
    ('BOTTLE-750', 'Бутылка для воды 750 мл'),
    ('MASS-G', 'Массажный пистолет'),
    ('MIRROR-LED', 'Зеркало с подсветкой')
)
INSERT INTO "ProductImage" ("productId", "fileKey", "isCover", "sortOrder")
SELECT p.id, 'catalog-' || p.article, 1, 0
FROM "Product" p JOIN catalog c ON c.article = p.article AND c.name = p.name
WHERE NOT EXISTS (SELECT 1 FROM "ProductImage" i WHERE i.productId = p.id);
