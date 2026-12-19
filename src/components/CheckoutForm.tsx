import AddressField from './AddressField';
import { useState } from 'react';
import { ChevronDown, MapPin, Zap, Truck, Package } from 'lucide-react';
import type { deliveryOptions } from '../lib/delivery';
import PostOffices from './PostOffices';
import { cartTotal, readCart, removeOrderedItems, type CartItem } from '../lib/cart';
import { contactAction } from '../lib/contact';
import { formatPrice } from '../lib/format';
import { go } from '../lib/go';
import type { QuotedLine } from '../lib/orders';
import { useCart } from './useCart';

type Quote = {
  lines: QuotedLine[];
  total: number;
  previousTotal: number;
};

export default function CheckoutForm({offices,rates}:Awaited<ReturnType<typeof deliveryOptions>>) {
  const [courier,setCourier]=useState(!offices.length);
  const [tariff,setTariff]=useState<'basic'|'fast'>('basic');
  const [flat,setFlat]=useState('');
  const [address,setAddress]=useState('');
  const [showOffices,setShowOffices]=useState(false);
  const [officeId,setOfficeId]=useState(offices[0]?.id);
  const [priority,setPriority]=useState(false);
  const office=offices.find(o=>o.id===officeId);
  const fee=courier ? rates[tariff] : 0;
  const priorityFee=priority ? rates.priority : 0;
  const delivery={method:courier?tariff:'post',priority,expectedFee:fee,expectedPriority:priorityFee,
    ...(courier?{address,flat}:{id:office?.id,revision:office?.revision})};
  const items = useCart();
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [contactTouched, setContactTouched] = useState(false);
  const [error, setError] = useState('');
  const [offered, setOffered] = useState<{ cart: CartItem[]; quote: Quote } | null>(null);
  const [pending, setPending] = useState(false);
  const quote = offered?.cart === items ? offered.quote : null;
  const goods=quote ? quote.lines.reduce((n,line)=>n+line.lineTotal,0) : cartTotal(items);
  const total=goods+fee+priorityFee;
  const contactError = contactTouched && !contactAction(contact);

  async function submit() {
    setContactTouched(true);
    if (pending || !contactAction(contact)) return;
    if (readCart() !== items) {
      setError('Корзина изменилась. Проверьте состав и сумму.');
      return;
    }
    const lines = quote
      ? quote.lines.map(({ productId, quantity, price }) => ({ productId, quantity, expectedPrice: price }))
      : items.map(({ productId, quantity, price }) => ({ productId, quantity, expectedPrice: price }));
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, contact, delivery, items: lines }),
      });
      const data = (await response.json()) as Quote & { error?: string; orderNumber?: string; needsConfirmation?: boolean };
      if (response.status === 409 && data.needsConfirmation) {
        setOffered({ cart: items, quote: data });
        return;
      }
      if (!response.ok || !data.orderNumber) {
        setError(data.error || 'Не удалось оформить заказ');
        return;
      }
      const receipt = `/order/${encodeURIComponent(data.orderNumber)}?created=1`;
      try {
        removeOrderedItems(items);
      } catch {
        // Номер уже выдан. Откроем заказ и при недоступном хранилище браузера.
      }
      await go(receipt, 'replace').catch(() => window.location.replace(receipt));
    } catch {
      setError('Нет связи с сервером. Попробуйте ещё раз.');
    } finally {
      setPending(false);
    }
  }

  if (pending && !items.length) return <p role="status">Открываем заказ…</p>;

  if (!items.length) {
    return (
      <div className="empty">
        <h1>Корзина пуста</h1>
        <a className="btn btn-primary" href="/">
          В каталог
        </a>
      </div>
    );
  }

  return (
    <div className="purchase">
      <section className="panel purchase-items">
        <div className="purchase-row"><h2>Ваш заказ</h2><a href="/cart">Изменить</a></div>
        {items.map(item=>{
          const price=quote?.lines.find(line=>line.productId===item.productId)?.price ?? item.price;
          return <div key={item.productId} className="purchase-item">
            <img src={item.image || '/no-photo.svg'} alt="" width={74} height={74}/>
            <div><strong>{item.name}</strong><small>{item.quantity} шт. × {formatPrice(price)}</small></div>
            <strong>{formatPrice(item.quantity*price)}</strong>
          </div>
        })}
      </section>
      <form className="purchase-form" onSubmit={event=>{event.preventDefault();void submit()}}>
        <fieldset disabled={pending} className="purchase-fields">
          <section className="panel">
            <h1>Оформление</h1>
            <div className="method-tabs" role="group" aria-label="Способ получения">
              <button type="button" disabled={!offices.length} aria-pressed={!courier} onClick={()=>setCourier(false)}><Package size={18}/>Почта России</button>
              <button type="button" aria-pressed={courier} onClick={()=>{setShowOffices(false);setCourier(true)}}><Truck size={18}/>Курьером</button>
            </div>
            {courier ? <div className="form-grid">
              <div className="rate-cards">
                {(['basic','fast'] as const).map(key=><label key={key}>
                  <input type="radio" name="tariff" checked={key===tariff} onChange={()=>setTariff(key)}/>
                  {key==='basic'?'Базовый':'Быстрый'}<strong>{formatPrice(rates[key])}</strong>
                </label>)}
              </div>
              <AddressField value={address} onChange={setAddress}/>
              <label className="label">Квартира
                <input className="input" name="flat" placeholder="Необязательно" maxLength={20} value={flat} onChange={e=>setFlat(e.target.value)}/>
              </label>
              <small>Время доставки согласует байер.</small>
            </div> : <details className="pickup-select" onToggle={e=>setShowOffices(e.currentTarget.open)}>
              <summary><MapPin size={20}/><span><small>Самовывоз · бесплатно</small>{office?.code} · {office?.address}</span><ChevronDown size={18}/></summary>
              {showOffices && <PostOffices offices={offices} value={officeId} onSelect={setOfficeId} />}
            </details>}
          </section>
          <section className="panel form-grid">
            <h2>Получатель</h2>
            <label className="label">Имя
              <input className="input" name="name" minLength={2} maxLength={80} autoComplete="name" value={name} onChange={e=>setName(e.target.value)} required/>
            </label>
            <label className="label">Телефон или почта
              <input className="input" name="contact" maxLength={120} placeholder="+7 999 123-45-67 или name@example.com"
                aria-invalid={contactError || undefined} aria-describedby={contactError?'contact-error':undefined}
                onBlur={()=>setContactTouched(true)} value={contact} onChange={e=>setContact(e.target.value)} required/>
              {contactError && <span className="field-error" id="contact-error">Введите телефон с кодом или почту в формате name@example.com.</span>}
            </label>
          </section>
          <label className="panel priority-choice">
            <Zap size={24} aria-hidden="true"/>
            <span>Приоритетный заказ<small>Особое внимание вашему заказу</small></span>
            <strong>{formatPrice(rates.priority)}</strong>
            <input type="checkbox" name="priority" aria-label="Приоритетный заказ" checked={priority} onChange={e=>setPriority(e.target.checked)}/>
          </label>
          <section className="panel form-grid">
            <div className="purchase-row grand" aria-live="polite"><strong>Итого</strong><strong>{formatPrice(total)}</strong></div>
            <div className="purchase-row"><span>Товары</span><span>{formatPrice(goods)}</span></div>
            <div className="purchase-row"><span>{courier?'Доставка до двери':'Самовывоз'}</span><span>{fee?formatPrice(fee):'Бесплатно'}</span></div>
            {priority && <div className="purchase-row"><span>Приоритет</span><span>{formatPrice(priorityFee)}</span></div>}
            {quote && <div className="banner banner-warn stack" role="alert">
              <strong>Цена изменилась. Подтвердите новую сумму.</strong>
              {quote.lines.filter(line=>line.changed).map(line=><div key={line.productId}>{line.name} · {formatPrice(line.expectedPrice)} → {formatPrice(line.price)}</div>)}
            </div>}
            <small>Без онлайн-оплаты. Оформляя заказ, вы принимаете <a href="/terms" target="_blank" rel="noopener">условия магазина</a>.</small>
            {error && <div role="alert" className="banner banner-bad">{error}</div>}
            <button type="submit" aria-label={pending?"Проверяем…":(quote?"Подтвердить на ":"Заказать на ")+formatPrice(total)} className="btn btn-primary order-submit">
              <span>{pending?'Проверяем…':quote?'Подтвердить':'Заказать'}</span><span>{formatPrice(total)}</span>
            </button>
          </section>
        </fieldset>
      </form>
    </div>
  );
}
