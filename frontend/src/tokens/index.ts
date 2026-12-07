import { premiumTokens } from './premium';

export { premiumTokens };

export const designTokens = {
  colors: {
    primary: '#2563eb',
    secondary: '#64748b',
    success: '#16a34a',
    warning: '#d97706',
    danger: '#dc2626',
    background: '#ffffff',
    foreground: '#0f172a',
  },
  spacing: {
    0: '0px', 1: '4px', 2: '8px', 3: '12px', 4: '16px', 6: '24px', 8: '32px',
  },
  typography: {
    sm: { fontSize: '0.875rem', lineHeight: '1.25rem' },
    base: { fontSize: '1rem', lineHeight: '1.5rem' },
    lg: { fontSize: '1.125rem', lineHeight: '1.75rem' },
  },
};

export type DesignTokens = typeof designTokens;
export type PremiumTokens = typeof premiumTokens;
