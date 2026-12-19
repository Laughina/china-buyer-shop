import { expect,it } from 'vitest';
import { suggestAddresses } from '../src/lib/addressSearch';

it('ищет только адреса Якутска, точный номер выше корпусов',()=>{
  expect(suggestAddresses('г. Якутск, ул. Дзержинского, д. 4')[0]).toBe('улица Дзержинского, 4');
  expect(suggestAddresses('петра алекс 81')[0]).toBe('улица Петра Алексеева, 81');
  expect(suggestAddresses('Москва, Арбат 1')).toEqual([]);
  expect(suggestAddresses('Д')).toEqual([]);
  expect(suggestAddresses('Дзерж')).toHaveLength(6);
});
