export const formatPrice = (value: string | number) => {
  // Convert to string if it's a number
  const valueStr = typeof value === 'string' ? value : String(value);

  // Handle empty strings
  if (!valueStr.trim()) return '0';

  const number = parseFloat(valueStr);
  if (isNaN(number)) return '0';

  // Format as integer if it's a whole number, otherwise with 2 decimal places
  return Number.isInteger(number) ? number.toString() : number.toFixed(2);
};
