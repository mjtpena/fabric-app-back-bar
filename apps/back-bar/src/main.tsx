import { ClipboardList, Flame, Info, Scale, Snowflake, Wine, Zap } from 'lucide-react';

import { mountApp } from '@x10/shared/runtime';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const icons = {
  '/': <Wine className="h-4 w-4" />,
  '/par-sheet': <ClipboardList className="h-4 w-4" />,
  '/speed-rail': <Zap className="h-4 w-4" />,
  '/last-call': <Flame className="h-4 w-4" />,
  '/ice-bin': <Snowflake className="h-4 w-4" />,
  '/bar-back': <Scale className="h-4 w-4" />,
  '/about': <Info className="h-4 w-4" />,
} as const;

const nav = config.nav.map((item) => ({
  ...item,
  icon: icons[item.to as keyof typeof icons],
}));

mountApp({ ...config, nav }, <App />);
