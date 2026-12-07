export const premiumTokens = {
  shadows: {
    soft: '0 2px 4px rgba(0, 0, 0, 0.05)',
    medium: '0 4px 6px rgba(0, 0, 0, 0.1)',
    strong: '0 10px 15px rgba(0, 0, 0, 0.15)',
    card: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
    cardHover: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
    button: '0 1px 2px rgba(0, 0, 0, 0.08)',
    buttonHover: '0 4px 8px rgba(0, 0, 0, 0.12)',
  },
  spacing: {
    18: '72px', 20: '80px', 24: '96px',
  },
  typography: {
    '3xl': { fontSize: '2rem', fontWeight: '600' },
    '4xl': { fontSize: '2.25rem', fontWeight: '600' },
    '5xl': { fontSize: '3rem', fontWeight: '700' },
    '6xl': { fontSize: '3.75rem', fontWeight: '700' },
    subtitle: { fontSize: '1.25rem', fontWeight: '500' },
    tableHeader: { fontSize: '0.875rem', fontWeight: '500' },
  },
  borderRadius: { card: '12px', button: '12px', input: '8px' },
  animations: {
    buttonHover: 'transform 150ms ease-out',
    buttonPress: 'transform 100ms ease-out',
    inputFocus: 'border-color 200ms ease-out, box-shadow 200ms ease-out',
    cardHover: 'transform 200ms ease-out, box-shadow 200ms ease-out',
  },
  layout: {
    maxWidth: { container: '1280px' },
    padding: { section: '32px', mobile: '24px', desktop: '48px' },
    table: { rowHeight: '64px', cellPaddingX: '16px', cellPaddingY: '20px' },
    form: { sectionSpacing: '20px', fieldSpacing: '16px' },
    touchTarget: { minimum: '44px' },
  },
  variants: {
    button: { sizes: {
      sm: { paddingX: '12px', paddingY: '8px' },
      md: { paddingX: '16px', paddingY: '12px' },
      lg: { paddingX: '20px', paddingY: '16px' },
    } },
    card: { padding: '24px' },
    input: { paddingX: '12px' },
  },
} as const;
