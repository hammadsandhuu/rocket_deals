import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Slider } from '@/components/ui/slider';
import clientCategoryService from '@/helpers/client-category-service';
import {
  PostStatuses,
  SearchDateRanges,
  SearchDiscountRanges,
  SearchFilters,
} from '@/types';
import { Filter } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Checkbox } from './ui/checkbox';

interface SearchFiltersProps {
  filters: Required<SearchFilters>;
  onChange: (filters: SearchFilters) => void;
  onApply: (filters: SearchFilters) => void;
}

const dateRanges: { label: string; value: SearchDateRanges }[] = [
  { label: 'Past 24 Hours', value: '24h' },
  { label: 'Past Week', value: '1w' },
  { label: 'Past Month', value: '1m' },
  { label: 'Past Year', value: '1y' },
  { label: 'All Time', value: 'all' },
];

const discountRanges: { label: string; value: SearchDiscountRanges }[] = [
  { label: 'No Discount', value: '' },
  { label: '10% off or more', value: '10' },
  { label: '25% off or more', value: '25' },
  { label: '50% off or more', value: '50' },
  { label: '75% off or more', value: '75' },
];

export function SearchFiltersComponent({
  filters,
  onChange,
  onApply,
}: SearchFiltersProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [localFilters, setLocalFilters] = useState(filters);
  const [activeFiltersCount, setActiveFiltersCount] = useState(0);
  const [openAccordion, setOpenAccordion] = useState<string | undefined>();

  const statuses: PostStatuses[] = ['active', 'expired'];

  useEffect(() => {
    let count = 0;
    if (filters.datePosted !== 'all') count++;
    if (filters.discount !== '') count++;
    if (
      filters.priceRange &&
      (filters.priceRange[0] !== 0 || filters.priceRange[1] !== 10000)
    )
      count++;
    if (filters.categories && filters.categories.length > 0) count++;
    if (filters.stores && filters.stores.length > 0) count++;
    if (filters.subCategories && filters.subCategories.length > 0) count++;
    setActiveFiltersCount(count);
  }, [filters]);

  const updateFilters = (newFilters: Partial<SearchFilters>) => {
    setLocalFilters((prev) => ({ ...prev, ...newFilters }));
  };

  const applyFilters = () => {
    onChange(localFilters);
    setIsOpen(false);
    onApply(localFilters);
  };

  const resetFilters = () => {
    const defaultFilters: Required<SearchFilters> = {
      datePosted: 'all',
      discount: '',
      priceRange: [0, 10000],
      categories: [],
      subCategories: [],
      stores: [],
      statuses: ['active'],
    };

    setLocalFilters(defaultFilters);
    onChange(defaultFilters);
  };

  // Compute relevant subcategories only if categories have been selected.
  const selectedCategoriesSubCats =
    localFilters.categories.length > 0
      ? Array.from(
          new Set(
            localFilters.categories.flatMap((catSlug) => {
              const found = clientCategoryService.categories.find(
                (c) => c.slug === catSlug,
              );
              return found ? found.subCategories : [];
            }),
          ),
        )
      : [];

  const FiltersContent = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Filters</h2>
        <Button variant="ghost" onClick={resetFilters}>
          Reset
        </Button>
      </div>

      <Accordion
        type="single"
        collapsible
        value={openAccordion}
        onValueChange={setOpenAccordion}
        className="w-full"
      >
        <AccordionItem value="date">
          <AccordionTrigger>Date Posted</AccordionTrigger>
          <AccordionContent>
            <RadioGroup
              value={localFilters.datePosted}
              onValueChange={(value) =>
                updateFilters({ datePosted: value as SearchDateRanges })
              }
            >
              <div className="space-y-2">
                {dateRanges.map((range) => (
                  <div
                    key={range.value}
                    className="flex items-center space-x-2"
                  >
                    <RadioGroupItem
                      value={range.value}
                      id={`date-${range.value}`}
                    />
                    <Label htmlFor={`date-${range.value}`}>{range.label}</Label>
                  </div>
                ))}
              </div>
            </RadioGroup>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="discount">
          <AccordionTrigger>Discount</AccordionTrigger>
          <AccordionContent>
            <RadioGroup
              value={localFilters.discount}
              onValueChange={(value) =>
                updateFilters({ discount: value as SearchDiscountRanges })
              }
            >
              <div className="space-y-2">
                {discountRanges.map((range) => (
                  <div
                    key={range.value}
                    className="flex items-center space-x-2"
                  >
                    <RadioGroupItem
                      value={range.value}
                      id={`discount-${range.value}`}
                    />
                    <Label htmlFor={`discount-${range.value}`}>
                      {range.label}
                    </Label>
                  </div>
                ))}
              </div>
            </RadioGroup>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="price">
          <AccordionTrigger>Price Range</AccordionTrigger>
          <AccordionContent>
            <div className="space-y-4 p-2">
              <Slider
                defaultValue={[0, 10000]}
                value={localFilters.priceRange}
                min={0}
                max={10000}
                step={1}
                onValueChange={(value) =>
                  updateFilters({ priceRange: value as [number, number] })
                }
              />
              <div className="flex items-center justify-between">
                <div>
                  <Label>Min</Label>
                  <div className="text-lg font-semibold">
                    ${localFilters.priceRange[0]}
                  </div>
                </div>
                <div className="text-center">to</div>
                <div>
                  <Label>Max</Label>
                  <div className="text-lg font-semibold">
                    ${localFilters.priceRange[1]}
                  </div>
                </div>
              </div>
            </div>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="categories">
          <AccordionTrigger>Categories</AccordionTrigger>
          <AccordionContent>
            <div className="space-y-2">
              {clientCategoryService.categories.map((category) => (
                <div
                  key={category.slug}
                  className="flex items-center space-x-2"
                >
                  <Checkbox
                    checked={localFilters.categories.includes(category.slug)}
                    onCheckedChange={(checked) => {
                      const newCategories = checked
                        ? [...localFilters.categories, category.slug]
                        : localFilters.categories.filter(
                            (c) => c !== category.slug,
                          );
                      updateFilters({ categories: newCategories });
                      // Reset subcategories when categories change.
                      updateFilters({ subCategories: [] });
                    }}
                    id={`category-${category.slug}`}
                  />
                  <Label htmlFor={`category-${category.slug}`}>
                    {category.name}
                  </Label>
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>

        {/* Conditionally render Subcategories only if categories are selected */}
        {localFilters.categories.length > 0 &&
          selectedCategoriesSubCats.length > 0 && (
            <AccordionItem value="subcategories">
              <AccordionTrigger>Subcategories</AccordionTrigger>
              <AccordionContent>
                <div className="space-y-2">
                  {selectedCategoriesSubCats.map((subCat) => (
                    <div key={subCat} className="flex items-center space-x-2">
                      <Checkbox
                        checked={localFilters.subCategories.includes(subCat)}
                        onCheckedChange={(checked) => {
                          const newSubCats = checked
                            ? [...localFilters.subCategories, subCat]
                            : localFilters.subCategories.filter(
                                (s) => s !== subCat,
                              );
                          updateFilters({ subCategories: newSubCats });
                        }}
                        id={`subCategory-${subCat}`}
                      />
                      <Label htmlFor={`subCategory-${subCat}`}>{subCat}</Label>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          )}

        <AccordionItem value="Status">
          <AccordionTrigger>Status</AccordionTrigger>
          <AccordionContent>
            {statuses.map((status) => (
              <div key={status} className="flex items-center space-x-2">
                <Checkbox
                  checked={localFilters.statuses.includes(status)}
                  onCheckedChange={(checked) => {
                    const newStatus = checked
                      ? [...localFilters.statuses, status]
                      : localFilters.statuses.filter((s) => s !== status);
                    updateFilters({ statuses: newStatus });
                  }}
                  id={`status-${status}`}
                />
                <Label htmlFor="hide-expired" className="text-sm">
                  {status}
                </Label>
              </div>
            ))}
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <div className="sticky bottom-0 bg-background pt-4 border-t">
        <Button className="w-full" onClick={applyFilters}>
          Apply Filters
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <div className="hidden lg:block w-64 shrink-0">
        <FiltersContent />
      </div>

      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetTrigger asChild>
          <Button variant="outline" size="sm" className="lg:hidden">
            <Filter className="h-4 w-4 mr-2" />
            Filters
            {activeFiltersCount > 0 && (
              <span className="ml-1 rounded-full bg-primary w-5 h-5 text-[10px] flex items-center justify-center text-primary-foreground">
                {activeFiltersCount}
              </span>
            )}
          </Button>
        </SheetTrigger>
        <SheetContent side="bottom" className="h-[90vh]">
          <SheetHeader>
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <div className="mt-4 overflow-y-auto pb-24">
            <FiltersContent />
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
