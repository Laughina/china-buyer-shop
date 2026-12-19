import { useEffect, useRef, useState } from 'react';
import { Expand, LocateFixed, Minimize } from 'lucide-react';
import type { Map as LeafletMap, Marker } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '../styles/geo.css';

export type Pin = {
  id: number;
  title: string;
  detail: string;
  coords: [number, number];
  color: string;
};
type Props = {
  pins: Pin[];
  selected: number | null;
  onSelect: (id: number) => void;
  origin?: [number, number];
  onPosition?: (lat: number, lng: number) => void;
};

export default function GeoMap({ pins, selected, onSelect, origin, onPosition }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const reset = useRef<() => void>(() => {});
  const markers = useRef(new Map<number, Marker>());
  const [expanded, setExpanded] = useState(false);
  const [message,setMessage] = useState('Загружаем карту…');
  const callbacks = useRef({ onSelect, onPosition });
  callbacks.current = { onSelect, onPosition };
  const selection = useRef(selected);
  selection.current = selected;

  useEffect(() => {
    let disposed = false;
    let map: LeafletMap | undefined;
    let observer: ResizeObserver | undefined;
    const container = surface.current!;
    const start = async () => {
      const L = await import('leaflet');
      if (disposed) return;
      const view = L.map(container, { scrollWheelZoom:false, zoomSnap:0.25, minZoom:2, maxZoom:19 });
      map = view;
      const bounds = L.latLngBounds(pins.map(pin=>pin.coords));
      if (origin) bounds.extend(origin);
      const fit = () => {
        if (!container.clientWidth) return;
        view.invalidateSize({pan:false});
        view.fitBounds(bounds,{padding:[35,44],maxZoom:15,animate:false});
      };
      reset.current = fit;
      let previousWidth = 0;
      observer = new ResizeObserver(() => {
        if (!container.clientWidth) return;
        if (!previousWidth) fit();
        else view.invalidateSize();
        previousWidth = container.clientWidth;
      });
      observer.observe(container);
      fit();
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
        maxZoom:19, referrerPolicy:'strict-origin-when-cross-origin',
      }).on('tileload',()=>setMessage('')).on('tileerror',()=>setMessage('Подложка карты недоступна. Выберите точку по метке или в списке.')).addTo(view);
      if (origin) {
        L.circleMarker(origin,{radius:7,weight:3,color:'white',fillColor:'#102b40',fillOpacity:1})
          .bindTooltip('Якутск',{permanent:true,direction:'bottom'}).addTo(view);
      }
      for (const pin of pins) {
        if (origin) L.polyline([origin,pin.coords],{dashArray:'5 7', color:pin.color, weight:2.5, opacity:.8, interactive:false}).addTo(view);
        const icon = L.divIcon({className:'geo-pin', iconSize:[36,36], iconAnchor:[18,18],popupAnchor:[0,-15]});
        const marker=L.marker(pin.coords,{icon,title:pin.title,alt:pin.title,riseOnHover:true}).addTo(view);
        const el=marker.getElement()!;
        el.style.setProperty('--pin',pin.color);
        el.setAttribute('aria-label',pin.title);
        const info=document.createElement('div');
        const title=document.createElement('strong');
        title.textContent=pin.title;
        info.append(title,document.createElement('br'),document.createTextNode(pin.detail));
        marker.bindPopup(info,{maxWidth:215,autoPanPadding:[16,36]});
        marker.on('click',()=>callbacks.current.onSelect(pin.id));
        markers.current.set(pin.id,marker);
        if (pin.id===selection.current) {
          el.classList.add('geo-selected');
          if (container.clientWidth && !callbacks.current.onPosition) marker.openPopup();
        }
      }
      if (callbacks.current.onPosition) view.on('click',({latlng})=>callbacks.current.onPosition?.(latlng.lat,latlng.lng));
    };
    void start().catch(()=>{if(!disposed)setMessage('Не удалось открыть карту. Список доступен ниже.')});
    return () => {
      disposed=true;
      observer?.disconnect();
      markers.current.clear();
      map?.remove();
    };
  },[pins,origin]);

  useEffect(()=>{
    for(const [id,marker] of markers.current){
      marker.getElement()?.classList.toggle('geo-selected',id===selected);
      if(id===selected && surface.current?.clientWidth) marker.openPopup();
      else marker.closePopup();
    }
  },[selected]);

  useEffect(()=>{
    if(!expanded)return;
    const old=document.body.style.overflow;
    document.body.style.overflow='hidden';
    const close=(e:KeyboardEvent)=>{if(e.key==='Escape')setExpanded(false)};
    document.addEventListener('keydown',close);
    return ()=>{document.body.style.overflow=old;document.removeEventListener('keydown',close)};
  },[expanded]);

  return <div ref={box} className={'geo-box'+(expanded?' geo-wide':'')}>
    <div ref={surface} className="geo-surface" aria-label="Интерактивная карта" />
    <div className="geo-tools">
      <button type="button" aria-label="Показать все точки" title="Показать все точки" onClick={()=>reset.current()}><LocateFixed size={19}/></button>
      <button type="button" aria-label={expanded?'Свернуть карту':'Развернуть карту'} aria-pressed={expanded} onClick={()=>setExpanded(!expanded)}>
        {expanded?<Minimize size={19}/>:<Expand size={19}/>}
      </button>
    </div>
    {message && <small className="geo-notice" role="status">{message}</small>}
  </div>;
}
