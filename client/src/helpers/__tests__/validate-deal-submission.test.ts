import type { DealFormValues } from '@/types';

import { validateAndTransformDealSubmission } from '../validate-and-transform-deal-submission';

/**
 * A helper to create a valid DealFormValues object.
 * Adjust the default values as needed.
 */
const createValidData = (
  overrides?: Partial<DealFormValues>,
): DealFormValues => ({
  dealUrl: 'https://example.com/deal',
  title: 'Test Deal',
  content: 'This is a great deal!',
  price: '50',
  originalPrice: '100',
  storeSlug: 'store-slug',
  categorySlug: 'category-slug',
  subCategorySlug: 'sub-category-slug',
  imageFiles: [new File(['dummy content'], 'dummy.png')],
  currency: 'USD',
  subtitle: '',
  ...overrides,
});

describe('validateAndTransformDealSubmission', () => {
  it('returns an error for missing required fields', () => {
    const data = createValidData({ dealUrl: '   ', title: ' ' });
    const result = validateAndTransformDealSubmission(data);
    expect(result.valid).toBe(false);
    expect(result).toEqual({
      valid: false,
      error: {
        title: 'Missing Fields',
        description: 'Please fill in all required fields before submitting.',
        variant: 'destructive',
      },
    });
  });

  it('returns an error for missing price and subtitle', () => {
    const data = createValidData({ price: '   ', subtitle: '   ' });
    const result = validateAndTransformDealSubmission(data);
    expect(result.valid).toBe(false);
    expect(result).toEqual({
      valid: false,
      error: {
        title: 'Missing Price or Subtitle',
        description:
          'Please provide either a price or a subtitle for the deal.',
        variant: 'destructive',
      },
    });
  });

  it('returns a valid result when price is provided and subtitle is empty, with formatted prices and non-provided originalPrice remains empty', () => {
    const data = createValidData({
      subtitle: '',
      price: ' 50 ',
      originalPrice: '', // originalPrice is not provided
    });
    const result = validateAndTransformDealSubmission(data);
    expect(result.valid).toBe(true);
    if (result.valid !== false) {
      expect(result.submissionData.price).toBe('50');
      expect(result.submissionData.originalPrice).toBe(''); // remains empty
    }
  });

  it('returns a valid result when originalPrice is provided; both are formatted', () => {
    const data = createValidData({
      subtitle: '',
      price: ' 50 ',
      originalPrice: ' 75 ',
    });
    const result = validateAndTransformDealSubmission(data);
    expect(result.valid).toBe(true);
    if (result.valid !== false) {
      expect(result.submissionData.price).toBe('50');
      expect(result.submissionData.originalPrice).toBe('75');
    }
  });

  it('preserves both price and subtitle when both are provided, with formatted prices and provided originalPrice', () => {
    const data = createValidData({
      subtitle: 'Special Offer',
      price: '100',
      originalPrice: '150',
    });
    const result = validateAndTransformDealSubmission(data);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.submissionData.price).toBe('100');
      expect(result.submissionData.originalPrice).toBe('150');
      expect(result.submissionData.subtitle).toBe('Special Offer');
    }
  });

  it('returns an error if originalPrice is set while price is not provided', () => {
    // Case: User provides a subtitle, leaves price blank, but accidentally sets originalPrice.
    const data = createValidData({
      subtitle: 'Special Offer',
      price: '   ',
      originalPrice: '200',
    });
    const result = validateAndTransformDealSubmission(data);
    expect(result.valid).toBe(false);
    expect(result).toEqual({
      valid: false,
      error: {
        title: 'Invalid Price',
        description: 'Original Price cannot be set if Price is not provided.',
        variant: 'destructive',
      },
    });
  });

  it('sets price to 0.00 when only subtitle is provided', () => {
    const data = createValidData({
      subtitle: 'Special Offer',
      price: '   ',
      originalPrice: '',
    });
    const result = validateAndTransformDealSubmission(data);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.submissionData.price).toBe('0');
      expect(result.submissionData.originalPrice).toBe('');
      expect(result.submissionData.subtitle).toBe('Special Offer');
    }
  });

  it('returns an error for invalid price format', () => {
    const data = createValidData({
      price: 'not-a-number',
    });
    const result = validateAndTransformDealSubmission(data);
    expect(result.valid).toBe(false);
    expect(result).toEqual({
      valid: false,
      error: {
        title: 'Invalid Price',
        description: 'Price must be a valid number',
        variant: 'destructive',
      },
    });
  });

  it('returns an error for invalid originalPrice format', () => {
    const data = createValidData({
      price: '50',
      originalPrice: 'not-a-number',
    });
    const result = validateAndTransformDealSubmission(data);
    expect(result.valid).toBe(false);
    expect(result).toEqual({
      valid: false,
      error: {
        title: 'Invalid Original Price',
        description: 'Original price must be a valid number',
        variant: 'destructive',
      },
    });
  });

  it('handles numeric price values correctly', () => {
    const data = createValidData({
      price: 50, // numeric instead of string
      originalPrice: 100, // numeric instead of string
    });
    const result = validateAndTransformDealSubmission(data);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.submissionData.price).toBe('50');
      expect(result.submissionData.originalPrice).toBe('100');
    }
  });

  it('formats decimal prices correctly', () => {
    const data = createValidData({
      price: '50.5',
      originalPrice: '100.75',
    });
    const result = validateAndTransformDealSubmission(data);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.submissionData.price).toBe('50.50');
      expect(result.submissionData.originalPrice).toBe('100.75');
    }
  });

  it('formats whole number prices without decimals', () => {
    const data = createValidData({
      price: '50.00',
      originalPrice: '100.00',
    });
    const result = validateAndTransformDealSubmission(data);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.submissionData.price).toBe('50');
      expect(result.submissionData.originalPrice).toBe('100');
    }
  });

  it('returns an error when no images are provided', () => {
    const data = createValidData({
      imageFiles: [],
    });
    const result = validateAndTransformDealSubmission(data);
    expect(result.valid).toBe(false);
    expect(result).toEqual({
      valid: false,
      error: {
        title: 'Missing Fields',
        description: 'Please fill in all required fields before submitting.',
        variant: 'destructive',
      },
    });
  });

  it('returns an error when storeSlug is missing', () => {
    const data = createValidData({
      storeSlug: '',
    });
    const result = validateAndTransformDealSubmission(data);
    expect(result.valid).toBe(false);
    expect(result).toEqual({
      valid: false,
      error: {
        title: 'Missing Fields',
        description: 'Please fill in all required fields before submitting.',
        variant: 'destructive',
      },
    });
  });

  it('returns an error when categorySlug is missing', () => {
    const data = createValidData({
      categorySlug: '',
    });
    const result = validateAndTransformDealSubmission(data);
    expect(result.valid).toBe(false);
    expect(result).toEqual({
      valid: false,
      error: {
        title: 'Missing Fields',
        description: 'Please fill in all required fields before submitting.',
        variant: 'destructive',
      },
    });
  });

  it('returns an error when content is missing', () => {
    const data = createValidData({
      content: '',
    });
    const result = validateAndTransformDealSubmission(data);
    expect(result.valid).toBe(false);
    expect(result).toEqual({
      valid: false,
      error: {
        title: 'Missing Fields',
        description: 'Please fill in all required fields before submitting.',
        variant: 'destructive',
      },
    });
  });
});
