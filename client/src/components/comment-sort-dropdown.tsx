import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

export type CommentSortOption = 'Top' | 'Controversial' | 'New' | 'Old';

interface CommentSortDropdownProps {
  value: CommentSortOption;
  onValueChange: (value: CommentSortOption) => void;
  className?: string;
}

export function CommentSortDropdown({
  value,
  onValueChange,
  className,
}: CommentSortDropdownProps) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className={cn('w-[140px] h-9', className)}>
        <SelectValue placeholder="Sort by" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="Top">Top</SelectItem>
        <SelectItem value="Controversial">Controversial</SelectItem>
        <SelectItem value="New">New</SelectItem>
        <SelectItem value="Old">Old</SelectItem>
      </SelectContent>
    </Select>
  );
}
