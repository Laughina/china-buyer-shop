import data from './yakutsk.json';

// © OpenStreetMap contributors, ODbL 1.0, 2026-12-19. Only addr:city=Якутск.
const normalize = (value: string) => value.toLowerCase().replace(/ё/g,'е')
  .replace(/[.,]+/g,' ').replace(/\s+/g,' ').trim();
const streets = Object.entries(data).map(([name,houses]) => ({
  name, key:normalize(name), houses,
}));

export function suggestAddresses(value: string) {
  const query = normalize(value).replace(/^(?:г )?якутск */,'')
    .replace(/(?:^| )(?:ул|улица|д|дом)(?= |$)/g,' ').trim()
    .replace(/^пр-т /,'проспект ');
  if (query.length < 2) return [];
  const parts = query.split(/ +/);
  const number = /^\d/.test(parts.at(-1)!) && parts.length>1 ? parts.pop()! : '';
  const matches = streets.filter(s=>parts.every(word=>s.key.includes(word)));
  const exact: string[] = [];
  const rest: string[] = [];
  for (const {name,houses} of matches) {
    for (const house of houses) {
      const key = normalize(house);
      if (!key.startsWith(number)) continue;
      const line = name+', '+house;
      if (number && key===number) exact.push(line);
      else if(rest.length<6) rest.push(line);
      if (!number) break;
    }
  }
  // With one matching street show more of its houses.
  if (!number && matches.length===1) return matches[0].houses.slice(0,6).map(h=>matches[0].name+', '+h);
  return [...exact,...rest].slice(0,6);
}
