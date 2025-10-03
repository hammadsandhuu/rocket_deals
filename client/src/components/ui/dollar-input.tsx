import { Input } from '@/components/ui/input';
import { UseFormRegisterReturn } from 'react-hook-form';

function DollarInput({
  register,
  ...props
}: React.ComponentProps<typeof Input> & {
  register: UseFormRegisterReturn;
}) {
  return (
    <div className="relative">
      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-muted-foreground">
        $
      </span>
      <Input
        // Use a text field with a numeric keyboard
        type="text"
        inputMode="decimal"
        // This pattern allows one or more digits, with an optional decimal point and up to two decimals
        pattern="^\d+(\.\d{0,2})?$"
        // Restrict key presses to digits and a single dot (unless already present)
        onKeyDown={(e) => {
          const allowedKeys = [
            'Backspace',
            'Delete',
            'ArrowLeft',
            'ArrowRight',
            'Tab',
            'Home',
            'End',
            'c',
            'v',
            'x',
            'a',
            'C',
            'V',
            'X',
            'A',
            'Control',
            'Shift',
          ];
          // Allow if any of the allowed keys are pressed with Ctrl/Cmd
          if (e.ctrlKey || e.metaKey) {
            return;
          }
          if (allowedKeys.includes(e.key)) return;

          // Allow digits
          if (/\d/.test(e.key)) return;

          // Allow a single dot if not already present and not the first character
          if (e.key === '.') {
            if (
              e.currentTarget.value.includes('.') ||
              e.currentTarget.value === ''
            ) {
              e.preventDefault();
            }
            return;
          }
          e.preventDefault();
        }}
        // Ensure pasted content matches the valid dollar format
        onPaste={(e) => {
          const pastedData = e.clipboardData.getData('Text');
          if (!/^\d+(\.\d{0,2})?$/.test(pastedData)) {
            e.preventDefault();
          }
        }}
        className="
          pl-7 
          [appearance:textfield] 
          [&::-webkit-outer-spin-button]:appearance-none 
          [&::-webkit-inner-spin-button]:appearance-none
        "
        {...register} // Correctly typed register prop
        {...props}
      />
    </div>
  );
}

export { DollarInput };
