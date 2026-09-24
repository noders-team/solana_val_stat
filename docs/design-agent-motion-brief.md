# SolStat — brief for the design agent

## Product and audience

SolStat is a Solana validator dashboard by NODERS. Operators use it to check validator health and epoch performance; delegators compare validators and stake pools; infrastructure users find RPC endpoints and snapshots. The interface is a working data tool, not a marketing landing page. Its value is fast scanning, trustworthy figures, and clear paths from a summary to the underlying validator or pool.

## Existing visual direction

- Restrained statistical interface in two themes: warm off-white and dark green in light mode; deep blue-green canvas and muted mint accents in dark mode. Both use thin dividers and compact data tables.
- Sans-serif typography. Keep numerical values prominent and labels quiet.
- Use the semantic color tokens in `src/app/globals.css` for new surfaces, text, charts, and controls. Check both themes; the header toggle saves a manual choice and otherwise follows the system preference.
- Use NODERS identity deliberately. Avoid generic glowing cards, decorative gradients, excess rounded rectangles, floating badges, and movement on every element.
- The user has repeatedly asked for a less templated, less “AI-looking” board. References include Blockworks' Jito BAM dashboard: information density and hierarchy matter more than ornament.

## Data truth that motion must preserve

- Validator data is normally polled every 60 seconds; some API layers can serve cached or stale data. An animation must never imply a continuous live feed when no fresh sample arrived.
- Epoch number and progress come from Solana RPC. Show progress from the latest received value; do not run a simulated timer between responses.
- TVC is credits relative to the best validator in the comparison, not an absolute theoretical maximum. APY is an estimate. Keep these labels precise.
- Historical epoch statistics and the five-epoch carousel can contain an incomplete current epoch. Do not visually equate incomplete and completed epochs.
- Pool criteria may combine automated checks, attestations, and human review. Animation must not suggest a decision is final when a criterion is unmeasured or requires review.

## Motion goals and first-pass specification

| Place | Trigger | Motion | Purpose |
| --- | --- | --- | --- |
| Network epoch metric | A new fetched epoch-progress value | A thin progress line moves to the new fraction in about 600 ms; reset immediately at epoch rollover | Make the real epoch state legible without inventing activity |
| Network summary metric | Its displayed value actually changes after a fetch | Brief, local highlight that fades within about 650 ms | Identify what changed without flashing the whole page |
| Expanded statistics / disclosures | User opens a section | Content appears with 4–6 px movement and opacity over 180–220 ms | Preserve the relationship between control and revealed data |
| Five-epoch carousel | User selects another epoch | The selected panel enters from the navigation direction with a subtle horizontal shift and opacity over about 200 ms | Clarify which epoch is now in focus |
| Page navigation | The destination route becomes available | Keep the header stable and bring in the page over about 220 ms; preserve a viewport-height content area while data loads | Avoid an abrupt route swap or a collapsed loading page |

Keep the motion confined to the affected content. No number count-up, looping chart effects, staggered page-load entrances, or animation of every table row on the 60-second poll. Prefer CSS opacity and transform. Do not add an animation library for this pass. All motion must respect `prefers-reduced-motion`; information and controls must remain usable when animations are disabled.

## UX and accessibility constraints

- Preserve existing page hierarchy, metric labels, keyboard controls, focus states, and chart/table semantics.
- Do not shift the header, navigation, or other metrics when one value changes.
- A progress line must have a text equivalent or be hidden from assistive technology when the same value is already announced nearby.
- For the epoch carousel, keep selected tab state and the panel relationship clear to screen readers. A transition must not delay access to the new data.
- Motion should still look intentional at mobile widths and should not cause horizontal overflow.

## Code map for implementation

- `src/components/NetworkStatsBar.tsx`: network metrics, epoch progress, and expandable secondary statistics.
- `src/components/EpochCarousel.tsx`: five-epoch selection and detail panel.
- `src/components/AnalyticsDashboard.tsx`: expandable network breakdowns.
- `src/app/globals.css`: visual tokens, component styles, and the existing reduced-motion rule.
- `src/hooks/useValidators.ts`: validator polling and fetch lifecycle. Do not change polling cadence for animation.

## Acceptance checks

1. A stable value produces no recurring highlight; a changed value highlights only its own metric.
2. Epoch progress changes only after new data and never performs a long reverse sweep at rollover.
3. Carousel selection works with mouse, keyboard, and touch; its data is immediately available after selection.
4. Expanded content reveals without disturbing adjacent layout; closing and reopening remain predictable.
5. At reduced-motion preference, content updates immediately without movement.
6. Desktop and narrow layouts remain readable with no clipping or cumulative layout shift from animation.

Design source for motion/accessibility constraints: [Vercel Web Design Guidelines](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines).
