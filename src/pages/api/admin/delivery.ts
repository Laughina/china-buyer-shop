import { getDb } from '../../../lib/db';
import { requireUser } from '../../../lib/guards';
import { api, json, readBody, readToken } from '../../../lib/http';

export const POST = api(async ({ request,cookies }) => {
  const db = getDb();
  await requireUser(db,readToken(cookies),['admin']);
  const data = await readBody(request);
  if (data.action === 'fee') {
    const {basic,fast,priority}=data;
    const valid=(n:unknown):n is number => typeof n==='number' && Number.isInteger(n) && n>=1 && n<=100000;
    if(!valid(basic)||!valid(fast)||!valid(priority)||fast<basic) return json({error:'Проверьте цены. Быстрая доставка не может быть дешевле базовой.'},400);
    const rates={basic,fast,priority};
    await db.deliverySettings.upsert({where:{id:1},update:rates,create:{id:1,...rates}});
    return json({ok:true});
  }
  if(data.action !== 'office') return json({error:'Неизвестная операция'},400);
  const text=(key:string)=>typeof data[key]==='string' ? data[key].trim() : '';
  const code=text('code'), address=text('address'), phone=text('phone'), hours=text('hours');
  const { lat,lng,active,id,revision }=data;
  if(!/^\d{6}$/.test(code) || address.length<5 || address.length>160 || !hours || hours.length>120 ||
     !/^[+\d ()-]{6,30}$/.test(phone) || typeof active!=='boolean' ||
     typeof lat!=='number' || Math.abs(lat)>85 || typeof lng!=='number' || Math.abs(lng)>180) {
    return json({error:'Проверьте шестизначный индекс, адрес, часы работы, телефон и координаты'},400);
  }
  const fields={code,address,phone,hours,lat,lng,active};
  try {
    if(id===null) return json({office:await db.postOffice.create({data:fields})});
    if(typeof id!=='number'|| !Number.isSafeInteger(id) || typeof revision!=='number' || !Number.isSafeInteger(revision)) {
      return json({error:'Некорректное отделение'},400);
    }
    const office=await db.postOffice.update({where:{id,revision},data:{...fields,revision:{increment:1}}});
    return json({office});
  } catch(error) {
    if(error instanceof Error && 'code' in error){
      if(error.code==='P2002') return json({error:'Такой индекс уже есть'},409);
      if(error.code==='P2025') return json({error:'Данные изменились. Обновите страницу.'},409);
    }
    throw error;
  }
});
