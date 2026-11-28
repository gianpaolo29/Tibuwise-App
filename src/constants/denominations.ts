export const DENOM = {
  1:  { bg: '#E4E8F4', text: '#6E7491', label: '₱1' },
  5:  { bg: '#D1FAE5', text: '#059669', label: '₱5' },
  10: { bg: '#FEF3C7', text: '#D97706', label: '₱10' },
  20: { bg: '#EDE9FE', text: '#7C3AED', label: '₱20' },
} as const;

export type Denomination = keyof typeof DENOM;
