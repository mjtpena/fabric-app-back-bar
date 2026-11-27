/**
 * Domain constants and thresholds for Back Bar (Beverage Par Planner).
 */

/** Drinks per drinker by hour index (first-hour rush, second hour, steady pour thereafter). */
export const HOURLY: readonly number[] = [2.0, 1.2, 1.0];

/** Default par safety buffer (10%). */
export const BUFFER_STANDARD = 0.1;

/** Perishable non-returnable mixer buffer (20%). */
export const BUFFER_NON_RETURNABLE_MIXER = 0.2;

/** Sale-or-return buffer (5%). */
export const BUFFER_RETURNABLE = 0.05;

/** Mixed drinks poured per bartender per minute. */
export const POURS_PER_MIN = 2.5;

/** Sustainable utilisation factor for first-hour peak throughput. */
export const BARTENDER_UTILIZATION = 0.8;

/** Target first-hour queue wait ceiling in minutes. */
export const TARGET_QUEUE_WAIT_MIN = 5;

/** Ice weight in kg per guest. */
export const ICE_KG_PER_GUEST = 0.5;

/** Additional ice weight in kg per spirit serve. */
export const ICE_KG_PER_SPIRIT_SERVE = 0.3;

/** Rolling window in minutes for live pour-rate projection. */
export const RATE_WINDOW_MIN = 30;

/** Mixer volume in ml paired with each spirit serve. */
export const MIXER_ML_PER_SPIRIT_SERVE = 150;

/** Soft drink and water serves per guest per hour. */
export const SOFT_WATER_SERVES_PER_GUEST_HOUR = 0.25;

/** Standard ice bag weight in kg for cold-room planning. */
export const ICE_BAG_KG = 5;

/** Standard cold-room shelf capacity in cases. */
export const CASES_PER_SHELF = 6;
