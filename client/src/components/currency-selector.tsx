import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getCurrencyFlag } from '@/helpers/get-currency-flag.ts';
import { useCurrency } from '@/hooks/use-currency';

export const CurrencySelector = () => {
  const { currency, changeCurrency } = useCurrency();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <span className="inline text-sm px-2 py-1 cursor-pointer">
          {getCurrencyFlag(currency)}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-32">
        <DropdownMenuLabel className="text-sm font-medium">
          Currency
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => changeCurrency('USD')}
          className={currency === 'USD' ? 'font-bold' : ''}
        >
          🇺🇸 USD
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => changeCurrency('CAD')}
          className={currency === 'CAD' ? 'font-bold' : ''}
        >
          🇨🇦 CAD
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
