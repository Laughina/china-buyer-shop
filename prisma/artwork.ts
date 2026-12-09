import sharp from 'sharp';

const PALETTES: Array<[string, string]> = [
  ['#c0362c', '#f6d2cb'],
  ['#1d4e89', '#d5e4f5'],
  ['#2f6b45', '#d7eadc'],
  ['#9a6700', '#f6e6c4'],
  ['#6b3a4a', '#f3dbe3'],
  ['#3e4a55', '#e3e8ee'],
];

function palette(article: string): [string, string] {
  let hash = 0;
  for (const char of article) hash = (hash + char.charCodeAt(0)) % PALETTES.length;
  return PALETTES[hash] ?? ['#c0362c', '#f6d2cb'];
}

function motif(kind: string, variant: number, ink: string): string {
  const shift = variant * 18;
  if (kind === 'cup') {
    return `<path d="M220 ${190 + shift} h260 v230 q0 100 -130 100 q-130 0 -130 -100 z" fill="${ink}"/>
      <path d="M480 ${240 + shift} h60 q55 0 55 62 q0 62 -55 62 h-60" fill="none" stroke="${ink}" stroke-width="20" stroke-linecap="round"/>`;
  }
  if (kind === 'buds') {
    return `<circle cx="${300 + shift}" cy="340" r="90" fill="${ink}"/>
      <circle cx="${500 - shift}" cy="340" r="90" fill="${ink}"/>
      <rect x="370" y="430" width="60" height="120" rx="30" fill="${ink}"/>`;
  }
  if (kind === 'lamp') {
    return `<path d="M250 470 h300 l-40 90 h-220 z" fill="${ink}"/>
      <rect x="370" y="560" width="60" height="80" fill="${ink}"/>
      <rect x="310" y="640" width="180" height="24" rx="8" fill="${ink}"/>`;
  }
  if (kind === 'bottle') {
    return `<rect x="330" y="160" width="140" height="70" rx="16" fill="${ink}"/>
      <path d="M300 250 h200 l30 360 h-260 z" fill="${ink}"/>`;
  }
  return `<rect x="${210 + shift}" y="190" width="340" height="340" rx="48" fill="${ink}"/>
    <circle cx="400" cy="360" r="${90 + variant * 10}" fill="#fff" fill-opacity="0.28"/>`;
}

/** Рисует простую карточку товара. В сиде это заменяет фото, пока байер не загрузит свои. */
export async function drawProduct(article: string, kind: string, variant: number): Promise<Buffer> {
  const [ink, paper] = palette(article);
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
  <rect width="800" height="800" fill="${paper}"/>
  <circle cx="620" cy="140" r="90" fill="${ink}" opacity="0.18"/>
  ${motif(kind, variant, ink)}
</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}
