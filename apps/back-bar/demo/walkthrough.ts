import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  title: 'Back Bar — Beverage Par Planner',
  scenes: [
    {
      name: 'Back Bar shelf',
      path: '/',
      say: [
        'Every holiday party bar order starts as a guess—until wine runs dry at nine-forty and forty cartons of ginger beer stay sealed.',
        'Back Bar models the entire evening on three lit glass shelves, one bottle per product.',
        'Each bottle shows its projected liquid level at the scrubbed hour, a brass par tick, and a dashed ghost line for actual pours.',
      ],
    },
    {
      name: 'Scrub timeline & lens',
      say: [
        'Scrubbing the mirror timeline forward drains each bottle along the first-hour rush curve.',
        'Switching to the Burn risk lens highlights Marlborough Sauvignon—projected to run dry before close.',
      ],
      act: async (page) => {
        await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Burn risk/ }).click();
        await page.getByTestId('timeline-slider').fill('4');
      },
    },
    {
      name: 'Today panel & bartender view',
      say: [
        'Clicking the dry-before-close alert in Today focuses the exact bottle on the shelf.',
        'Switching View As to Bartender narrows the shelf to the speed rail.',
      ],
      act: async (page) => {
        await page.getByRole('button', { name: /Marlborough Sauvignon runs dry/ }).click();
        await page.getByRole('radiogroup', { name: 'View as' }).getByRole('radio', { name: /Bartender/ }).click();
      },
    },
    {
      name: 'Par sheet & whole cases',
      path: '/par-sheet',
      say: [
        'On the Par Sheet, serves convert to bottles, add the safety buffer, subtract stock on hand, and round up to whole supplier cases.',
        'Every number matches the accessible List view on the shelf.',
      ],
    },
    {
      name: 'Speed rail pour',
      path: '/speed-rail',
      say: [
        'During service, bartenders tap big Speed Rail buttons to log pours.',
        'Each pour updates the 30-minute rolling burn rate and stock-out forecast automatically.',
        'That is Back Bar: right cases ordered, right bartenders staffed, and zero surprise dry bottles.',
      ],
      act: async (page) => {
        await page.getByRole('button', { name: /Pour \+5 Marlborough Sauvignon/ }).click();
      },
    },
  ],
};
