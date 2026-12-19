import { useMemo, useState, type FormEvent } from 'react';
import type { PostOffice } from '@prisma/client';
import type { deliveryOptions } from '../lib/delivery';
import GeoMap from './GeoMap';
import { toast } from './Toaster';

const blank:PostOffice={id:0,code:'',address:'',hours:'',phone:'8 800 100-00-00',lat:62.03,lng:129.73,active:true,revision:0};

export default function DeliveryAdmin({offices,rates}:Awaited<ReturnType<typeof deliveryOptions>>) {
  const [points,setPoints]=useState(offices);
  const [draft,setDraft]=useState<PostOffice>(offices[0] ?? blank);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState('');
  const pins=useMemo(()=>[{id:1,title:'Положение отделения',coords:[draft.lat,draft.lng] as [number,number],color:'#c72025',detail:'Выберите другое место нажатием на карту'}],[draft.lat,draft.lng]);
  async function save(e:FormEvent<HTMLFormElement>,action:'fee'|'office'){
    e.preventDefault();
    const values=new FormData(e.currentTarget);
    const body=action==='fee' ? {action,basic:Number(values.get('basic')),fast:Number(values.get('fast')),priority:Number(values.get('priority'))}
      : {...draft,id:draft.id || null,action};
    setPending(true);
    setError('');
    try {
      const result=await fetch('/api/admin/delivery',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      const data=await result.json();
      if(!result.ok) return setError(data.error || 'Проверьте данные');
      if(data.office){
        setPoints(old=>[...old.filter(o=>o.id!==data.office.id),data.office].sort((a,b)=>a.code.localeCompare(b.code)));
        setDraft(data.office);
      }
      toast('Изменения сохранены');
    }catch{setError('Не удалось сохранить. Проверьте соединение.')}
    finally{setPending(false)}
  }
  return <div className="stack">
    <h1>Доставка</h1>
    <form className="panel stack" onSubmit={e=>save(e,'fee')}>
      <h2>Тарифы в рублях за заказ</h2>
      <div className="actions">
        {([['basic','Базовый'],['fast','Быстрый'],['priority','Приоритет']] as const).map(([key,title])=>
          <label className="label" key={key}>{title}<input className="input" type="number" min={1} max={100000} name={key} defaultValue={rates[key]} required /></label>)}
      </div>
      <button className="btn btn-primary" disabled={pending}>Сохранить тарифы</button>
    </form>
    <form className="panel stack" onSubmit={e=>save(e,'office')}>
      <h2>Почтовые отделения</h2>
      <select className="input" aria-label="Редактировать отделение" disabled={pending} value={draft.id} onChange={e=>{setDraft(points.find(o=>o.id===Number(e.target.value)) ?? blank);setError('')}}>
        <option value="0">＋ Новое отделение</option>
        {points.map(o=><option key={o.id} value={o.id}>{o.code} · {o.address}{o.active?'':' (скрыто)'}</option>)}
      </select>
      <div className="split">
        <div className="form-grid">
          {([['code','Индекс'],['address','Адрес'],['hours','Часы работы'],['phone','Телефон']] as const).map(([key,label])=>
            <label key={key} className="label">{label}<input className="input" required pattern={key==='code'?'[0-9]{6}':undefined} value={draft[key]} onChange={e=>setDraft({...draft,[key]:e.target.value})}/></label>)}
          <label><input type="checkbox" checked={draft.active} onChange={e=>setDraft({...draft,active:e.target.checked})}/> Показывать покупателям</label>
        </div>
        <div style={{minWidth:0}}>
          <GeoMap pins={pins} selected={1} onSelect={()=>{}} onPosition={(lat,lng)=>setDraft({...draft,lat:+lat.toFixed(6),lng:+lng.toFixed(6)})} />
          <small>Нажмите на карту, чтобы переместить метку. {draft.lat}, {draft.lng}</small>
        </div>
      </div>
      <button className="btn btn-primary" disabled={pending}>{draft.id?'Сохранить отделение':'Создать отделение'}</button>
    </form>
    {error && <div role="alert" className="banner banner-bad">{error}</div>}
  </div>;
}
