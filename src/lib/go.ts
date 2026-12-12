/** Мягкий переход: Astro подменяет страницу без полной перезагрузки файлов. */
export async function go(href: string, history: 'push' | 'replace' = 'push') {
  const { navigate } = await import('astro:transitions/client');
  await navigate(href, { history });
}
