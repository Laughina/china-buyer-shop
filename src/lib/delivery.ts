import type { Prisma } from '@prisma/client';
import { getDb } from './db';

const defaultRates = {basic:199,fast:299,priority:99};

export async function deliveryOptions(admin = false) {
  const db = getDb();
  const [offices, settings] = await Promise.all([
    db.postOffice.findMany({ where: admin ? {} : { active: true }, orderBy: { code: 'asc' } }),
    db.deliverySettings.findUnique({ where: { id: 1 } }),
  ]);
  return { offices, rates: settings ?? defaultRates };
}

export async function resolveDelivery(tx: Prisma.TransactionClient, input: unknown) {
  if (!input || typeof input !== 'object') return { error: 'Выберите способ получения' } as const;
  const data = input as Record<string,unknown>;
  if (data.method !== 'post' && data.method !== 'basic' && data.method !== 'fast') return {error:'Выберите способ получения'} as const;
  const rates=await tx.deliverySettings.findUnique({where:{id:1}}) ?? defaultRates;
  const priorityFee=data.priority === true ? rates.priority : 0;
  const deliveryFee=data.method === 'post' ? 0 : rates[data.method];
  if (data.expectedFee !== deliveryFee || data.expectedPriority !== priorityFee) {
    return {error:'Стоимость услуг изменилась. Обновите страницу и проверьте новую сумму.'} as const;
  }
  if (data.method === 'post') {
    if (typeof data.id !== 'number' || !Number.isSafeInteger(data.id)) return { error:'Выберите отделение Почты России' } as const;
    const office = await tx.postOffice.findUnique({ where: { id: data.id } });
    if (!office?.active || data.revision !== office.revision) {
      return { error:'Данные отделения изменились. Обновите страницу и выберите отделение ещё раз.' } as const;
    }
    return { deliveryMethod:'post', deliveryAddress:office.code + ', ' + office.address, deliveryFee, priorityFee };
  }
  const flat = typeof data.flat==='string' ? data.flat.trim().replace(/\s+/g,' ') : '';
  const address = typeof data.address === 'string' ? data.address.trim().replace(/\s+/g,' ').replace(/^(?:г\.? )?якутск[, ]+/i,'') : '';
  if (flat.length>20 || address.length+(flat ? flat.length+6 : 0)>200) return {error:'Сократите адрес или номер квартиры'} as const;
  if (address.length < 5 || address.length > 200 || !/\d/.test(address) || !/[а-яёa-z]/i.test(address)) {
    return { error:'Укажите улицу и номер дома в Якутске' } as const;
  }
  return { deliveryMethod:data.method, deliveryAddress:'Якутск, '+address+(flat?', кв. '+flat:''), deliveryFee, priorityFee };
}
