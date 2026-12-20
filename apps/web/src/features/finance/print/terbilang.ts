const ONES = [
  '',
  'satu',
  'dua',
  'tiga',
  'empat',
  'lima',
  'enam',
  'tujuh',
  'delapan',
  'sembilan',
  'sepuluh',
  'sebelas',
];

function spellInt(n: number): string {
  if (n < 12) return ONES[n] ?? '';
  if (n < 20) return `${spellInt(n - 10)} belas`;
  if (n < 100) {
    const rest = n % 10;
    return `${spellInt(Math.floor(n / 10))} puluh${rest ? ` ${spellInt(rest)}` : ''}`;
  }
  if (n < 200) {
    const rest = n - 100;
    return `seratus${rest ? ` ${spellInt(rest)}` : ''}`;
  }
  if (n < 1000) {
    const rest = n % 100;
    return `${spellInt(Math.floor(n / 100))} ratus${rest ? ` ${spellInt(rest)}` : ''}`;
  }
  if (n < 2000) {
    const rest = n - 1000;
    return `seribu${rest ? ` ${spellInt(rest)}` : ''}`;
  }
  if (n < 1_000_000) {
    const rest = n % 1000;
    return `${spellInt(Math.floor(n / 1000))} ribu${rest ? ` ${spellInt(rest)}` : ''}`;
  }
  if (n < 1_000_000_000) {
    const rest = n % 1_000_000;
    return `${spellInt(Math.floor(n / 1_000_000))} juta${rest ? ` ${spellInt(rest)}` : ''}`;
  }
  const rest = n % 1_000_000_000;
  return `${spellInt(Math.floor(n / 1_000_000_000))} miliar${rest ? ` ${spellInt(rest)}` : ''}`;
}

export function terbilangId(amount: number): string {
  const intVal = Math.round(Math.abs(amount));
  if (intVal === 0) return 'Nol rupiah';
  const words = spellInt(intVal).replace(/\s+/g, ' ').trim();
  return `${words.charAt(0).toUpperCase()}${words.slice(1)} rupiah`;
}
