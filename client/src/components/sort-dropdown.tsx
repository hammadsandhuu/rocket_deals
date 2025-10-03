import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { SortOrder } from '@/types';

interface SortDropdownProps {
  value: SortOrder;
  onValueChange: (value: SortOrder) => void;
  className?: string;
}

export function SortDropdown({
  value,
  onValueChange,
  className,
}: SortDropdownProps) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className={cn('w-[140px] h-9', className)}>
        <SelectValue placeholder="Sort by" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="popularity_desc">Most Popular</SelectItem>
        <SelectItem value="popularity_asc">Least Popular</SelectItem>
        <SelectItem value="newest">Newest</SelectItem>
        <SelectItem value="oldest">Oldest</SelectItem>
        <SelectItem value="price_asc">Price (Low to High)</SelectItem>
        <SelectItem value="price_desc">Price (High to Low)</SelectItem>
      </SelectContent>
    </Select>
  );
}
