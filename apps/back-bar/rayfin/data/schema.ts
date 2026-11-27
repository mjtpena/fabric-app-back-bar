import { AppMarker } from './AppMarker.js';
import { BarPlan } from './BarPlan.js';
import { Person } from './Person.js';
import { PourLog } from './PourLog.js';
import { Product } from './Product.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  BarPlan: BarPlan;
  Product: Product;
  PourLog: PourLog;
};

export const schema = [Person, AppMarker, BarPlan, Product, PourLog];
