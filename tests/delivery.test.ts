import { beforeEach,expect,it } from 'vitest';
import { getDb } from '../src/lib/db';
import { placeOrder,toPublicOrder,getOrderByNumber } from '../src/lib/orders';
import { callApi,createUser,postDelivery,resetDb,sessionFor } from './helpers';
import { POST } from '../src/pages/api/admin/delivery';

const db=getDb();
beforeEach(resetDb);
async function buy(delivery:unknown,expectedPrice=790) {
  const product=await db.product.upsert({where:{article:'S'},update:{},create:{article:'S',slug:'test',name:'Кружка',price:790,description:'',published:true,searchBlob:'s'}});
  return placeOrder(db,{name:'Анна',contact:'buyer@example.com',delivery,items:[{productId:product.id,quantity:2,expectedPrice}]});
}

it.each([['basic',199],['fast',299]] as const)('проверяет тариф %s и скрывает домашний адрес',async(method,expectedFee)=>{
  const data={method,expectedFee,priority:true,expectedPriority:99,address:'Улица Тестовая, 55'};
  expect((await buy({...data,expectedFee:0})).ok).toBe(false);
  expect((await buy({...data,expectedPriority:0})).ok).toBe(false);
  expect((await buy({...data,address:''})).ok).toBe(false);
  expect(await buy(data,700)).toMatchObject({needsConfirmation:true,total:1580+expectedFee+99,previousTotal:1400+expectedFee+99});
  const result=await buy(data);
  if(!result.ok)throw Error('заказ отклонён');
  expect(result.total).toBe(1580+expectedFee+99);
  const stored=await getOrderByNumber(db,result.orderNumber);
  expect(stored?.deliveryAddress).toContain(data.address);
  expect(JSON.stringify(toPublicOrder(stored!))).not.toContain(data.address);
  expect(await db.order.count()).toBe(1);
});

it('фиксирует отделение, приоритет и отклоняет скрытую точку',async()=>{
  const data=await postDelivery();
  const order=await buy({...data,priority:true,expectedPriority:99});
  expect(order).toMatchObject({ok:true,total:1679});
  await db.postOffice.update({where:{id:data.id},data:{active:false,address:'Изменено'}});
  expect((await buy(data)).ok).toBe(false);
  expect((await db.order.findFirst())?.deliveryAddress).toContain('677000, Якутск');
});

it('не позволяет оператору изменить тариф, отклоняет устаревшие цены',async()=>{
  const operator=await createUser('operator');
  const admin=await createUser('admin');
  const body={action:'fee',basic:250,fast:350,priority:99};
  expect((await callApi(POST,{cookie:sessionFor(operator.id),body})).status).toBe(403);
  expect((await callApi(POST,{cookie:sessionFor(admin.id),body})).status).toBe(200);
  expect((await buy({method:'basic',address:'Тестовая 1',expectedFee:199,expectedPriority:0})).ok).toBe(false);
});
