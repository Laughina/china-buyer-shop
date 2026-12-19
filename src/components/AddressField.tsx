import { useState } from 'react';
import { MapPin } from 'lucide-react';
import { suggestAddresses } from '../lib/addressSearch';

export default function AddressField({value,onChange}:{value:string;onChange:(s:string)=>void}) {
  const [open,setOpen]=useState(false);
  const [active,setActive]=useState(-1);
  const options=open ? suggestAddresses(value) : [];
  function close() { setOpen(false); setActive(-1); }
  function choose(line:string) { onChange(line); close(); }
  return <div className="address-field">
    <label className="label" htmlFor="street-house">Адрес в Якутске</label>
    <input id="street-house" className="input" name="address" placeholder="Улица и дом" value={value}
      autoComplete="off" required minLength={5} maxLength={170} role="combobox"
      aria-autocomplete="list" aria-expanded={!!options.length} aria-controls="yakutsk-list"
      aria-activedescendant={options[active] ? 'house-'+active : undefined}
      onFocus={()=>setOpen(true)} onBlur={close}
      onChange={e=>{onChange(e.target.value); setOpen(true); setActive(-1)}}
      onKeyDown={e=>{
        if(e.key==='Escape') close();
        if(!options.length || e.nativeEvent.isComposing) return;
        if(e.key==='ArrowDown' || e.key==='ArrowUp') {
          e.preventDefault();
          setActive(e.key==='ArrowDown' ? (active+1)%options.length : active<=0 ? options.length-1 : active-1);
        }
        if(e.key==='Enter' && options[active]) {e.preventDefault(); choose(options[active]);}
      }}/>
    <div role="listbox" id="yakutsk-list" aria-label="Адреса Якутска" hidden={!options.length}>
      {options.map((line,i)=><div key={line} role="option" id={'house-'+i} aria-selected={active===i}
        onMouseDown={e=>e.preventDefault()} onClick={()=>choose(line)}>
        <MapPin size={16} aria-hidden="true"/><span>{line}</span>
      </div>)}
    </div>
    {open && value.trim().length>=2 && !options.length && <small role="status">Нет совпадений. Введите улицу и дом в Якутске вручную.</small>}
    {options.length>0 && <small>Якутск · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a></small>}
  </div>;
}
