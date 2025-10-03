import { Button } from '@/components/ui/button';
import { useLayout } from '@/hooks/use-layout';
import { LayoutGrid, List } from 'lucide-react';

export function LayoutToggle() {
  const { layout, setLayout } = useLayout();

  return (
    <div className="flex items-center border rounded-md">
      <Button
        variant={layout === 'grid' ? 'secondary' : 'ghost'}
        size="sm"
        className="rounded-none rounded-l-md h-8"
        onClick={() => setLayout('grid')}
      >
        <LayoutGrid className="h-3.5 w-3.5" />
        <span className="sr-only">Grid view</span>
      </Button>
      <Button
        variant={layout === 'list' ? 'secondary' : 'ghost'}
        size="sm"
        className="rounded-none rounded-r-md h-8"
        onClick={() => setLayout('list')}
      >
        <List className="h-3.5 w-3.5" />
        <span className="sr-only">List view</span>
      </Button>
    </div>
  );
}
