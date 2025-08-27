export function bucketCapital(v?: string) {
  const n = Number(String(v || '').replace(/[^\d]/g, '')) || 0;
  if (n < 10000) return '<10k';
  if (n < 25000) return '10k–25k';
  if (n < 50000) return '25k–50k';
  if (n < 100000) return '50k–100k';
  return '>100k';
}
export const capitalOrder = ['<10k','10k–25k','25k–50k','50k–100k','>100k'];
