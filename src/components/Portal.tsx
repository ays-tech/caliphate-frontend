'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Renders children into <body>. Use for modals and overlays: an ancestor with a
 * transform (e.g. the animate-fade-in on admin pages) would otherwise trap a
 * position:fixed element inside it, below the navbar and bottom nav.
 */
export default function Portal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? createPortal(children, document.body) : null;
}
