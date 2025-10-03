export const formatSlug = (storeSlug: string): string => {
  // Split the storeSlug by '-' and remove the first part (the currency)
  const parts = storeSlug.split('-');
  if (parts.length < 2) return storeSlug;

  // Join the remaining parts back together with spaces
  const withoutCurrency = parts.slice(1).join(' ');

  // Convert the string to title case
  const toTitleCase = (str: string): string =>
    str.replace(
      /\w\S*/g,
      (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase(),
    );

  return toTitleCase(withoutCurrency);
};
