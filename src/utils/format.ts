import type { CurrencyCode } from '../types/ledger';

const KHMER_MONTHS = [
  'មករា',
  'កុម្ភៈ',
  'មីនា',
  'មេសា',
  'ឧសភា',
  'មិថុនា',
  'កក្កដា',
  'សីហា',
  'កញ្ញា',
  'តុលា',
  'វិច្ឆិកា',
  'ធ្នូ',
];

export function getCurrentMonthKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function formatKhmerMonth(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const mIndex = Number(mStr) - 1;
  const monthName = KHMER_MONTHS[mIndex] ?? mStr;
  return `ខែ${monthName} ${yStr}`;
}

export function formatKhmerDate(dateKey: string): string {
  const [yStr, mStr, dStr] = dateKey.split('-');
  const mIndex = Number(mStr) - 1;
  const monthName = KHMER_MONTHS[mIndex] ?? mStr;
  const day = Number(dStr);
  return `${day} ${monthName} ${yStr}`;
}

export function toUsd(
  amount: number,
  currency: CurrencyCode,
  exchangeRate: number
): number {
  if (currency === 'USD') return amount;
  return amount / exchangeRate;
}

export function fromUsd(
  usdAmount: number,
  targetCurrency: CurrencyCode,
  exchangeRate: number
): number {
  if (targetCurrency === 'USD') return usdAmount;
  return Math.round(usdAmount * exchangeRate);
}

export function formatMoney(
  amount: number,
  currency: CurrencyCode,
  options: { signed?: boolean } = {}
): string {
  const absVal = Math.abs(amount);
  const sign = amount < 0 ? '-' : options.signed && amount > 0 ? '+' : '';
  if (currency === 'KHR') {
    const rounded = Math.round(absVal);
    return `${sign}${rounded.toLocaleString('en-US')} ៛`;
  }
  return `${sign}$${absVal.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
