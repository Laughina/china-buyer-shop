import { useMemo, useState } from 'react';
import { Navigation, MapPin } from 'lucide-react';
import type { PostOffice } from '@prisma/client';
import GeoMap, { type Pin } from './GeoMap';

type Props = { offices:PostOffice[]; value?:number; onSelect?:(id:number)=>void };
export default function PostOffices({offices,value,onSelect}:Props) {
  const [picked,setPicked]=useState(offices[0]?.id);
  const selected=offices.find(o=>o.id===(value ?? picked));
  const pins=useMemo<Pin[]>(()=>offices.map(o=>({
    id:o.id,coords:[o.lat,o.lng],color:'#c72025',title:'Почта России · '+o.code,detail:o.address+' · '+o.hours,
  })),[offices]);
  if(!offices.length) return <p>Пока нет доступных отделений. Выберите курьера.</p>;
  const choose=(id:number)=>{setPicked(id);onSelect?.(id)};
  return <div className="postal-list">
    <GeoMap pins={pins} selected={selected?.id ?? null} onSelect={choose} />
    <label className="label">Отделение Почты России
      <select className="input" value={selected?.id ?? ''} onChange={e=>choose(Number(e.target.value))}>
        {offices.map(o=><option key={o.id} value={o.id}>{o.code} · {o.address}</option>)}
      </select>
    </label>
    {selected && <div className="postal-detail" aria-live="polite">
      <strong><MapPin size={17}/> {selected.address}</strong>
      <span>{selected.hours}</span>
      <div className="actions">
        <a href={'tel:'+selected.phone.replace(/[^+0-9]/g,'')}>{selected.phone}</a>
        <a href={'https://www.pochta.ru/offices/'+selected.code} target="_blank" rel="noopener noreferrer">Проверить график ↗</a>
      </div>
      <a className="btn btn-ghost btn-small" target="_blank" rel="noopener noreferrer" href={`https://yandex.ru/maps/?rtext=~${selected.lat},${selected.lng}&rtt=auto`}><Navigation size={16}/> Построить маршрут</a>
    </div>}
  </div>;
}
