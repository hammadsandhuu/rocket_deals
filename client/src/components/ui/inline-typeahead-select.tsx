import { cn } from '@/lib/utils';
import { Check, ChevronDown } from 'lucide-react';
import * as React from 'react';

import { Command, CommandEmpty, CommandGroup, CommandItem } from './command';
import { Input } from './input';

export type TypeaheadOption = {
  label: string;
  value: string;
};

type InlineTypeaheadSelectProps = {
  value: string;
  onChange: (value: string) => void;
  options: TypeaheadOption[];
  placeholder?: string;
  disabled?: boolean;
  onSearch?: (search: string) => void;
};

export function InlineTypeaheadSelect({
  value: selectedValue,
  onChange,
  options,
  placeholder = 'Select...',
  disabled = false,
  onSearch,
}: InlineTypeaheadSelectProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [inputValue, setInputValue] = React.useState('');
  const [searchTerm, setSearchTerm] = React.useState('');

  const containerRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const selectedOption = React.useMemo(
    () => options.find((option) => option.value === selectedValue),
    [options, selectedValue],
  );

  React.useEffect(() => {
    setInputValue(selectedOption ? selectedOption.label : '');
  }, [selectedOption]);

  const filteredOptions = React.useMemo(() => {
    if (!searchTerm) return options;
    if (onSearch) return options;
    return options.filter((option) =>
      option.label.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  }, [options, searchTerm, onSearch]);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setInputValue(selectedOption ? selectedOption.label : '');
        setSearchTerm('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [selectedOption]);

  const handleFocus = () => {
    setIsOpen(true);
    setSearchTerm('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const currentInputValue = e.target.value;
    setInputValue(currentInputValue);
    setSearchTerm(currentInputValue);
    setIsOpen(true);
    if (onSearch) {
      onSearch(currentInputValue);
    }
  };

  const handleSelect = (option: TypeaheadOption | null) => {
    const newValue = option ? option.value : '';
    const newLabel = option ? option.label : '';

    if (option && option.value === selectedValue) {
      onChange('');
      setInputValue('');
      setSearchTerm('');
    } else {
      onChange(newValue);
      setInputValue(newLabel);
      setSearchTerm('');
    }
    setIsOpen(false);
    inputRef.current?.blur();
  };

  const toggleDropdown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsOpen(!isOpen);
    if (!isOpen) {
      inputRef.current?.focus();
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <Input
        ref={inputRef}
        type="text"
        placeholder={placeholder}
        value={inputValue}
        onChange={handleInputChange}
        onFocus={handleFocus}
        disabled={disabled}
        className="w-full pr-8"
        autoComplete="off"
      />
      <ChevronDown
        className="absolute right-2.5 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground cursor-pointer"
        onClick={toggleDropdown}
      />

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 border rounded-md shadow-lg bg-popover max-h-60 overflow-auto">
          <Command>
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup>
              {filteredOptions.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.label}
                  onSelect={() => {
                    if (option.value === selectedValue) {
                      handleSelect(option);
                    } else {
                      handleSelect(option);
                    }
                  }}
                  className="cursor-pointer"
                >
                  <Check
                    className={cn(
                      'mr-2 h-4 w-4',
                      selectedValue === option.value
                        ? 'opacity-100'
                        : 'opacity-0',
                    )}
                  />
                  {option.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </Command>
        </div>
      )}
    </div>
  );
}
