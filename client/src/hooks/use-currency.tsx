import { Currency } from '@/types';
import React, { createContext, useContext, useState } from 'react';

const SUPPORTED_CURRENCIES: Currency[] = ['USD', 'CAD'];
const DEFAULT_CURRENCY: Currency = 'USD';

const CurrencyContext = createContext<{
  currency: Currency;
  changeCurrency: (_currency: Currency) => void;
}>({
  currency: DEFAULT_CURRENCY,
  changeCurrency: (_currency: Currency) => {},
});

export const CurrencyProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const getInitialCurrency = (): Currency => {
    const storedCurrency = localStorage.getItem(
      'preferredCurrency',
    ) as Currency;
    if (SUPPORTED_CURRENCIES.includes(storedCurrency)) {
      return storedCurrency;
    }

    // Use a server-injected Accept-Language value if available; otherwise, fall back to navigator
    const acceptLanguage =
      typeof window !== 'undefined'
        ? // @ts-expect-error This comes from server
          window.INITIAL_ACCEPT_LANGUAGE ||
          navigator.language ||
          (navigator.languages && navigator.languages[0]) ||
          ''
        : '';

    if (acceptLanguage.includes('CA')) return 'CAD';
    if (acceptLanguage.includes('US')) return 'USD';

    return DEFAULT_CURRENCY;
  };

  const [currency, setCurrency] = useState<Currency>(getInitialCurrency);

  const changeCurrency = (newCurrency: Currency) => {
    if (SUPPORTED_CURRENCIES.includes(newCurrency)) {
      setCurrency(newCurrency);
      localStorage.setItem('preferredCurrency', newCurrency);
    }
  };

  return (
    <CurrencyContext.Provider value={{ currency, changeCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => useContext(CurrencyContext);
