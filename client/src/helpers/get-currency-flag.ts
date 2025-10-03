import { Currency } from '@/types';

export const getCurrencyFlag = (currency: Currency) => {
  return currency === 'CAD' ? '🇨🇦' : '🇺🇸';
};
