const digest = 'cc30886ba57a3064c3233f8b6942c3b3d61a7b16654c5a6fefd0b56b6fdae1a8';
export async function catalog() {
  const url = new URL('./index.json', import.meta.url);
  url.searchParams.set('sha', digest);
  const response = await fetch(url);
  if (!response.ok) throw new Error('Unavailable CAD catalog');
  const bytes = await response.arrayBuffer();
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const actual = Array.from(hash, b => b.toString(16).padStart(2, '0')).join('');
  if (actual !== digest) throw new Error('Unexpected CAD catalog');
  return JSON.parse(new TextDecoder().decode(bytes));
}
