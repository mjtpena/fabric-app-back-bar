import { AppShell } from '@x10/shared/runtime';
import { Callout, PageHeader, Section } from '@x10/shared/ui';

import {
  BARTENDER_UTILIZATION,
  BUFFER_NON_RETURNABLE_MIXER,
  BUFFER_RETURNABLE,
  BUFFER_STANDARD,
  HOURLY,
  ICE_KG_PER_GUEST,
  ICE_KG_PER_SPIRIT_SERVE,
  POURS_PER_MIN,
  RATE_WINDOW_MIN,
  SOFT_WATER_SERVES_PER_GUEST_HOUR,
} from '../domain/config';

export function AboutPage() {
  return (
    <AppShell>
      <div className="mx-auto max-w-4xl space-y-6 p-4 md:p-6">
        <PageHeader title="About Back Bar" />

        <Section title="What it does">
          <p className="text-sm leading-relaxed text-muted">
            Back Bar replaces guesswork bar orders with an hour-by-hour beverage demand curve. It converts guest headcount
            and drink mix into exact serves, bottles, and whole supplier cases with safety buffers, checks first-hour
            bartender throughput and ice weight, and tracks live pours on the night so you see which bottle will run dry
            before last call.
          </p>
        </Section>

        <Section title="Rules and thresholds">
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted">
            <li>
              <strong className="text-fg">Demand curve:</strong> {HOURLY.join(', ')} drinks per drinker per hour (first-hour
              rush, then steady pour; partial final hours pro-rated).
            </li>
            <li>
              <strong className="text-fg">Soft drinks & water:</strong> {SOFT_WATER_SERVES_PER_GUEST_HOUR} serves per guest
              per hour; mixers are 150 ml per spirit serve.
            </li>
            <li>
              <strong className="text-fg">Buffers & cases:</strong> {Math.round(BUFFER_STANDARD * 100)}% standard buffer,{' '}
              {Math.round(BUFFER_NON_RETURNABLE_MIXER * 100)}% for non-returnable mixers,{' '}
              {Math.round(BUFFER_RETURNABLE * 100)}% for sale-or-return lines, rounded up to whole pack sizes.
            </li>
            <li>
              <strong className="text-fg">Throughput & ice:</strong> {POURS_PER_MIN} pours/min per bartender at{' '}
              {Math.round(BARTENDER_UTILIZATION * 100)}% utilisation; ice = {ICE_KG_PER_GUEST} kg/guest +{' '}
              {ICE_KG_PER_SPIRIT_SERVE} kg per spirit serve.
            </li>
            <li>
              <strong className="text-fg">Live burn:</strong> Rolling {RATE_WINDOW_MIN}-minute pour rate projects stock-out
              time against close.
            </li>
          </ul>
        </Section>

        <Callout tone="neutral" title="Operational planning note">
          Back Bar supports beverage ordering, staffing, and responsible service planning; it is not legal, licensing, or
          compliance advice. Always follow local responsible service of alcohol regulations.
        </Callout>
      </div>
    </AppShell>
  );
}
