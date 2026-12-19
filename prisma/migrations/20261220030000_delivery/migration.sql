ALTER TABLE "Order" ADD COLUMN "deliveryMethod" TEXT;
ALTER TABLE "Order" ADD COLUMN "deliveryAddress" TEXT;
ALTER TABLE "Order" ADD COLUMN "deliveryFee" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Order" ADD COLUMN "priorityFee" INTEGER NOT NULL DEFAULT 0;
CREATE TABLE "DeliverySettings" (
  "id" INTEGER NOT NULL PRIMARY KEY DEFAULT 1,
  "basic" INTEGER NOT NULL DEFAULT 199,
  "fast" INTEGER NOT NULL DEFAULT 299,
  "priority" INTEGER NOT NULL DEFAULT 99
);
CREATE TABLE "PostOffice" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "code" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "hours" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "lat" REAL NOT NULL,
  "lng" REAL NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "revision" INTEGER NOT NULL DEFAULT 1
);
CREATE UNIQUE INDEX "PostOffice_code_key" ON "PostOffice"("code");
INSERT INTO "PostOffice" ("code","address","hours","phone","lat","lng") VALUES
('677000','Якутск, ул. Дзержинского, 4','Ежедневно 09:00–20:00','8 800 100-00-00',62.034010,129.744308),
('677005','Якутск, ул. Петра Алексеева, 81','Вт–сб 10:00–20:00, перерыв 14:00–15:00','8 800 100-00-00',62.043273,129.722484),
('677009','Якутск, ул. Дзержинского, 40, корп. 5','Вт–сб 11:00–18:00, перерыв 14:00–15:00','8 800 100-00-00',62.048038,129.741035);
