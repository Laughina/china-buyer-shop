const EMAIL = /^[^\s@(),:;<>\\[\]"]+@(?:[\p{L}\d](?:[\p{L}\d-]*[\p{L}\d])?\.)+[\p{L}\d](?:[\p{L}\d-]*[\p{L}\d])?$/u;

export function contactAction(raw: string): { href: string; label: string } | null {
  const value = raw.trim();
  if (value.length > 120 || /[\u0000-\u001f\u007f]/u.test(value)) return null;
  if (EMAIL.test(value) && !value.startsWith('.') && !value.includes('..') && !value.includes('.@')) {
    return { href: 'mailto:' + encodeURIComponent(value).replace('%40', '@'), label: 'Написать' };
  }

  const phone = value.replace(/[\s()-]/g, '');
  if (/^\+?\d{7,15}$/.test(phone)) return { href: 'tel:' + phone, label: 'Позвонить' };
  return null;
}
