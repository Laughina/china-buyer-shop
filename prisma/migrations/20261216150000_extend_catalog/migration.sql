-- Не менять товары байера при совпадении артикула или адреса.
BEGIN TRANSACTION;
CREATE TEMP TABLE additions AS SELECT article, slug, name, description, price, category, searchBlob FROM Product WHERE 0;
INSERT INTO additions VALUES
  ('CLOCK-RED', 'clock-red', 'Будильник настольный', 'Красный будильник с крупными цифрами и двумя звонками. Для тумбочки или рабочего стола.', 850, 'Дом', 'clock-red будильник настольный дом'),
  ('HAIR-OVAL', 'hair-oval', 'Щётка для волос овальная', 'Щётка с ручкой и металлическими зубчиками на мягком основании для ежедневного расчёсывания.', 490, 'Красота', 'hair-oval щетка для волос овальная красота'),
  ('METER-D', 'meter-d', 'Мультиметр цифровой', 'Портативный измерительный прибор с дисплеем, поворотным переключателем и парой щупов.', 1190, 'Инструменты', 'meter-d мультиметр цифровой инструменты'),
  ('PRESS-STEEL', 'press-steel', 'Френч-пресс из нержавеющей стали', 'Металлический корпус, ручка и поршень с фильтром. Для заваривания молотого кофе и листового чая.', 1390, 'Кухня', 'press-steel френч-пресс из нержавеющей стали кухня'),
  ('FLASH-32', 'flash-32', 'Флешка USB 3.0, 32 ГБ', 'USB-накопитель для переноса документов, фотографий и других файлов между компьютерами.', 590, 'Аксессуары', 'flash-32 флешка usb 3.0, 32 гб аксессуары'),
  ('HUB-4', 'hub-4', 'USB-хаб на 4 порта', 'Разветвитель для подключения мыши, клавиатуры и другой периферии к одному USB-порту ПК.', 690, 'Аксессуары', 'hub-4 usb-хаб на 4 порта аксессуары'),
  ('MIC-USB', 'mic-usb', 'Настольный USB-микрофон', 'Микрофон на настольной подставке для видеозвонков, стримов и записи голоса на компьютере.', 2490, 'Электроника', 'mic-usb настольный usb-микрофон электроника'),
  ('SOUND-USB', 'sound-usb', 'Компьютерные USB-колонки', 'Пара компактных колонок для ПК. Ставятся по бокам монитора и подключаются по USB.', 1590, 'Электроника', 'sound-usb компьютерные usb-колонки электроника');
DELETE FROM additions WHERE article IN (SELECT article FROM Product)
  OR slug IN (SELECT slug FROM Product)
  OR 'catalog-' || article IN (SELECT fileKey FROM ProductImage);

INSERT INTO Product (article, slug, name, description, price, category, searchBlob, published, updatedAt)
SELECT article, slug, name, description, price, category, searchBlob, 1, CURRENT_TIMESTAMP FROM additions;
INSERT INTO ProductImage (productId, fileKey, isCover, sortOrder)
SELECT id, 'catalog-' || article, 1, 0 FROM Product WHERE article IN (SELECT article FROM additions);
DROP TABLE additions;
COMMIT;
