import type { EarningSource } from '../types';

export const DEFAULT_EARNING_SOURCES: EarningSource[] = [
  { id: 'mosquito-net', name: 'Mosquito Net', category: 'active' },
  { id: 'facebook-boost', name: 'Facebook Boost', category: 'active' },
  { id: 'google-play', name: 'Google Play Console', category: 'passive' },
  { id: 'dps', name: 'DPS', category: 'passive' },
  { id: 'investment', name: 'Investment', category: 'passive' },
  { id: 'ad-tracker-pro', name: 'Ad Tracker Pro', category: 'software' },
  { id: 'expense-tracker', name: 'Personal Expense Tracker', category: 'software' },
  { id: 'parental-control', name: 'Parental Control App', category: 'software' },
];

export const PRAYERS = [
  { id: 'fazar' as const, label: 'FAZAR' },
  { id: 'zohor' as const, label: 'ZOHOR' },
  { id: 'asar' as const, label: 'ASAR' },
  { id: 'magriv' as const, label: 'MAGRIV' },
  { id: 'esha' as const, label: 'ESHA' },
];

export const SLEEP_TIME = '10:30 PM';
export const WAKE_TIME = '5:30 AM';
