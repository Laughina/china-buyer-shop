import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/**
 * Один клиент на процесс. В dev-сервере модуль перезагружается,
 * поэтому клиент лежит в globalThis и не открывает лишние соединения.
 */
export function getDb(): PrismaClient {
  if (!globalForPrisma.prisma) {
    globalForPrisma.prisma = new PrismaClient();
  }
  return globalForPrisma.prisma;
}

export type Db = PrismaClient;
