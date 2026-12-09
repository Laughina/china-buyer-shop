import { describe, expect, it } from 'vitest';
import { authorize } from '../src/lib/access';

describe('права на закрытые адреса', () => {
  it('пускает гостя на витрину и не пускает в кабинет', () => {
    expect(authorize('/', null)).toEqual({ kind: 'allow' });
    expect(authorize('/product/termokruzhka', null)).toEqual({ kind: 'allow' });
    expect(authorize('/order/LT-K7M2Q9PX', null)).toEqual({ kind: 'allow' });
    expect(authorize('/admin', null)).toEqual({ kind: 'login' });
    expect(authorize('/admin/orders/3', null)).toEqual({ kind: 'login' });
    expect(authorize('/api/admin/orders/3', null)).toEqual({ kind: 'login' });
    expect(authorize('/api/admin/products', null)).toEqual({ kind: 'login' });
  });

  it('оператору оставляет заказы и закрывает товары', () => {
    const operator = { role: 'operator' };
    expect(authorize('/admin/orders', operator)).toEqual({ kind: 'allow' });
    expect(authorize('/api/admin/orders/4', operator)).toEqual({ kind: 'allow' });
    expect(authorize('/admin/products', operator)).toEqual({ kind: 'forbidden' });
    expect(authorize('/admin/products/1', operator)).toEqual({ kind: 'forbidden' });
    expect(authorize('/admin/import', operator)).toEqual({ kind: 'forbidden' });
    expect(authorize('/admin/staff', operator)).toEqual({ kind: 'forbidden' });
    expect(authorize('/api/admin/products', operator)).toEqual({ kind: 'forbidden' });
    expect(authorize('/api/admin/uploads', operator)).toEqual({ kind: 'forbidden' });
    expect(authorize('/api/admin/import/preview', operator)).toEqual({ kind: 'forbidden' });
  });

  it('администратору открывает кабинет целиком', () => {
    const admin = { role: 'admin' };
    expect(authorize('/admin/products/new', admin)).toEqual({ kind: 'allow' });
    expect(authorize('/api/admin/staff', admin)).toEqual({ kind: 'allow' });
    expect(authorize('/api/orders', admin)).toEqual({ kind: 'allow' });
  });
});
