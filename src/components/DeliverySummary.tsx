import { formatPrice } from '../lib/format';

type Props = {
  deliveryMethod: string | null;
  deliveryFee: number;
  priorityFee: number;
  officeAddress?: string | null;
  deliveryAddress?: string | null;
};

export default function DeliverySummary({order}:{order:Props}) {
  if(!order.deliveryMethod) return null;
  const name=order.deliveryMethod==='post'?'Почта России · самовывоз':
    order.deliveryMethod==='fast'?'Курьер · быстрый':'Курьер · базовый';
  return <section className="banner stack" style={{overflowWrap:'anywhere'}}>
    <strong>{name} · {order.deliveryFee?formatPrice(order.deliveryFee):'Бесплатно'}</strong>
    <div>{order.deliveryAddress || order.officeAddress || 'Адрес виден только сотрудникам магазина'}</div>
    {order.priorityFee>0 && <strong style={{color:'#a72715'}}>⚡ Приоритетный заказ · {formatPrice(order.priorityFee)}</strong>}
  </section>;
}
