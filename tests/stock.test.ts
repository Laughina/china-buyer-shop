import { expect, it } from 'vitest';
import { getDb } from '../src/lib/db';
import { placeOrder } from '../src/lib/orders';
import { resetDb, postDelivery } from './helpers';

it('списывает только подтверждённое количество и отклоняет повторный заказ',async()=>{
  await resetDb();
  const db=getDb();
  const delivery=await postDelivery();
  const product=await db.product.create({data:{article:'S1',name:'Чашка',description:'',slug:'s1',price:100,stock:2,published:true,searchBlob:'s1'}});
  const buy=(expectedPrice:number)=>placeOrder(db,{name:'Анна',delivery,contact:'buyer@example.com',items:[{productId:product.id,quantity:2,expectedPrice}]});
  expect((await buy(10)).ok).toBe(false);
  expect((await buy(100)).ok).toBe(true);
  expect((await buy(100)).ok).toBe(false);
  expect((await db.product.findUniqueOrThrow({where:{id:product.id}})).stock).toBe(0);
});
