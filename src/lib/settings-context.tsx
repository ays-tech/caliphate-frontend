'use client';

import { createContext, useContext } from 'react';
import { DEFAULT_SETTINGS, type SiteSettings } from '@/lib/settings';

// The root layout reads settings on the server and hands them down here, so
// client components (navbar, footer, home hero, contact page) can use them.
const SettingsContext = createContext<SiteSettings>(DEFAULT_SETTINGS);

export function SettingsProvider({ value, children }: { value: SiteSettings; children: React.ReactNode }) {
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);
