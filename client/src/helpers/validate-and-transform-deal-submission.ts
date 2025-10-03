import { formatPrice } from '@/helpers/format-price.ts';
import type { DealFormValues } from '@/types';

export type ToastMessage = {
  title: string;
  description: string;
  variant: 'destructive';
};

export type ValidationResult =
  | { valid: false; error: ToastMessage }
  | { valid: true; submissionData: DealFormValues };

/**
 * Validates and transforms the deal submission data.
 *
 * - Validates required fields (including at least one image).
 * - Ensures that either a price or a subtitle is provided.
 * - If no price is provided, then originalPrice must not be set.
 * - If both price and subtitle are provided, leave both as-is (except formatting the price fields).
 * - If a subtitle is provided without a price, override price to "0".
 * - If originalPrice is not provided, leave it empty (null) rather than defaulting it to price.
 *
 * @param data - The deal form values.
 * @returns A ValidationResult:
 *    - If not valid, returns { valid: false, error: ToastMessage }.
 *    - If valid, returns { valid: true, submissionData } with transformed prices.
 */
export const validateAndTransformDealSubmission = (
  data: DealFormValues,
): ValidationResult => {
  // Basic field validation (including at least one image)
  if (
    !data.dealUrl.trim() ||
    !data.title.trim() ||
    !data.content.trim() ||
    !data.storeSlug.trim() ||
    !data.categorySlug.trim() ||
    data.imageFiles.length === 0
  ) {
    return {
      valid: false,
      error: {
        title: 'Missing Fields',
        description: 'Please fill in all required fields before submitting.',
        variant: 'destructive',
      },
    };
  }

  // Helper function to safely check if a value is empty
  const isEmpty = (value: string | number | undefined | null): boolean => {
    if (value === undefined || value === null) return true;
    if (typeof value === 'string') return !value.trim();
    return false;
  };

  // Helper function to safely convert to string
  const toString = (value: string | number | undefined | null): string => {
    if (value === undefined || value === null) return '';
    return String(value);
  };

  // Validate that either price or subtitle is provided
  if (isEmpty(data.price) && isEmpty(data.subtitle)) {
    return {
      valid: false,
      error: {
        title: 'Missing Price or Subtitle',
        description:
          'Please provide either a price or a subtitle for the deal.',
        variant: 'destructive',
      },
    };
  }

  // if no price is provided, originalPrice must not be set.
  if (isEmpty(data.price) && !isEmpty(data.originalPrice)) {
    return {
      valid: false,
      error: {
        title: 'Invalid Price',
        description: 'Original Price cannot be set if Price is not provided.',
        variant: 'destructive',
      },
    };
  }

  // Create a copy of data for transformation
  const submissionData = { ...data };

  // Handle price and originalPrice based on subtitle presence
  if (!isEmpty(data.subtitle)) {
    // If subtitle is provided
    if (isEmpty(data.price)) {
      // No price provided with subtitle - set to "0"
      submissionData.price = '0';
      submissionData.originalPrice = ''; // Clear original price when using subtitle
    } else {
      // Both subtitle and price provided
      // Validate price format before formatting
      const priceStr = toString(data.price);
      if (isNaN(parseFloat(priceStr))) {
        return {
          valid: false,
          error: {
            title: 'Invalid Price',
            description: 'Price must be a valid number',
            variant: 'destructive',
          },
        };
      }

      submissionData.price = formatPrice(data.price);

      // Validate originalPrice if provided
      if (!isEmpty(data.originalPrice)) {
        const originalPriceStr = toString(data.originalPrice);

        if (isNaN(parseFloat(originalPriceStr))) {
          return {
            valid: false,
            error: {
              title: 'Invalid Original Price',
              description: 'Original price must be a valid number',
              variant: 'destructive',
            },
          };
        }

        submissionData.originalPrice = formatPrice(data.originalPrice);
      } else {
        submissionData.originalPrice = '';
      }
    }
  } else {
    // No subtitle - price must be provided and valid
    if (isEmpty(data.price)) {
      return {
        valid: false,
        error: {
          title: 'Missing Price',
          description:
            'Please provide a valid price when no subtitle is given.',
          variant: 'destructive',
        },
      };
    }

    // Validate price format
    const priceStr = toString(data.price);
    if (isNaN(parseFloat(priceStr))) {
      return {
        valid: false,
        error: {
          title: 'Invalid Price',
          description: 'Price must be a valid number',
          variant: 'destructive',
        },
      };
    }

    submissionData.price = formatPrice(data.price);

    // Validate originalPrice if provided
    if (!isEmpty(data.originalPrice)) {
      const originalPriceStr = toString(data.originalPrice);

      if (isNaN(parseFloat(originalPriceStr))) {
        return {
          valid: false,
          error: {
            title: 'Invalid Original Price',
            description: 'Original price must be a valid number',
            variant: 'destructive',
          },
        };
      }

      submissionData.originalPrice = formatPrice(data.originalPrice);
    } else {
      submissionData.originalPrice = '';
    }
  }

  return { valid: true, submissionData };
};
