/**
 * App configuration. No React imports here: tools/seed-fabric.mjs loads this file in Node to export seed rows.
 */
import type { Persona } from '@x10/shared/identity';
import type { AppConfig } from '@x10/shared/runtime';

import { defs, type Schema } from './model';
import { seed } from './seed';

export const personas: Persona[] = [
  { sub: 'demo-admin', name: 'Alex Rivera', email: 'alex@example.com', isAdmin: true, role: 'Bar manager' },
  { sub: 'demo-bartender', name: 'Sam Taylor', email: 'sam@example.com', isAdmin: false, role: 'Bartender' },
  { sub: 'demo-viewer', name: 'Morgan Lee', email: 'morgan@example.com', isAdmin: false, role: 'Viewer' },
];

export const config: AppConfig<Schema> = {
  appId: 'back-bar',
  title: 'Back Bar',
  tagline: 'Beverage par & live pour planner',
  accent: 'amber',
  logoPaths: [
    'M8 3h8v3l2 4v10a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V10l2-4V3z',
    'M7 14h10',
    'M3 21h18',
  ],
  defs,
  personas,
  seed,
  nav: [
    { to: '/', label: 'Back Bar', end: true },
    { to: '/par-sheet', label: 'Par Sheet' },
    { to: '/speed-rail', label: 'Speed Rail' },
    { to: '/last-call', label: 'Last Call' },
    { to: '/ice-bin', label: 'Ice Bin' },
    { to: '/bar-back', label: 'Bar Back' },
    { to: '/about', label: 'About' },
  ],
};
