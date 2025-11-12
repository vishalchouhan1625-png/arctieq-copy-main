import { describe, it, expect } from 'vitest';

// Sample utility functions to test
const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount);
};

const calculatePercentage = (value, total) => {
  if (total === 0) return 0;
  return ((value / total) * 100).toFixed(1);
};

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US');
};

describe('Utility Functions', () => {
  describe('formatCurrency', () => {
    it('formats currency correctly', () => {
      expect(formatCurrency(1000)).toBe('$1,000');
      expect(formatCurrency(2850000)).toBe('$2,850,000');
    });

    it('handles zero value', () => {
      expect(formatCurrency(0)).toBe('$0');
    });

    it('handles negative values', () => {
      expect(formatCurrency(-500)).toBe('-$500');
    });
  });

  describe('calculatePercentage', () => {
    it('calculates percentage correctly', () => {
      expect(calculatePercentage(50, 100)).toBe('50.0');
      expect(calculatePercentage(75, 200)).toBe('37.5');
    });

    it('handles zero total', () => {
      expect(calculatePercentage(50, 0)).toBe(0);
    });

    it('handles zero value', () => {
      expect(calculatePercentage(0, 100)).toBe('0.0');
    });

    it('handles decimal results', () => {
      expect(calculatePercentage(1, 3)).toBe('33.3');
    });
  });

  describe('formatDate', () => {
    it('formats date correctly', () => {
      const date = '2025-01-15';
      const formatted = formatDate(date);
      expect(formatted).toMatch(/\d{1,2}\/\d{1,2}\/\d{4}/);
    });

    it('handles ISO date format', () => {
      const date = '2025-01-15T10:30:00Z';
      const formatted = formatDate(date);
      expect(formatted).toMatch(/\d{1,2}\/\d{1,2}\/\d{4}/);
    });
  });
});
