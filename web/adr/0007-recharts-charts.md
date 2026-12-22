# ADR-0007: Recharts for charts

- **Date:** 2026-12-21
- **Status:** Accepted
- **Deciders:** DFedizko

## Context

The dashboard needs two charts: the realized profit per bucket (a line that goes above and below zero) and the capital forecast per coming month (bars). Both must animate in, show formatted tooltips on hover, respond to the pointer, resize with the screen, and take their colours from the doop tokens, green for positive and red for negative. The `pick-ui-library` skill names Recharts as the curated chart library, and shadcn's `chart` component, which fits our UI foundation, is built on it. Hand-written SVG would mean reimplementing scales, axes, tooltips, resizing and animation. A canvas library (ECharts, Chart.js) would draw outside the DOM, where the tokens' CSS variables, Testing Library and screen readers can't reach.

## Decision

- We will draw charts with **Recharts 3**, added through `shadcn add chart`.
- We will keep **one shared, composable `Chart`** in `shared/ui/components/chart/` (`Chart`, `ChartTooltipCard`, `ChartTooltipTitle`, `ChartTooltipValue`) instead of shadcn's 370-line generated file: a `ResponsiveContainer` that fills its flex parent, with token classes for axes, grid and cursor. Features compose Recharts' primitives (`AreaChart`, `BarChart`, `Tooltip`...) inside it.
- We will **colour series with the tokens' CSS variables** (`var(--color-positive)`, `var(--color-danger)`...), never hex. A profit line that crosses zero uses a gradient whose stop sits at the zero offset, computed in `model/`.
- We will put **each chart's data in an `sr-only` table** inside a labelled `figure`, so screen readers and tests read the values, and keep Recharts' `accessibilityLayer` for keyboard navigation.
- We will **leave Recharts' `isAnimationActive: "auto"`**: charts animate in, and stay still under `prefers-reduced-motion`.

## Consequences

- The charts are SVG in the DOM: tokens, theme classes and tests reach them.
- happy-dom has no layout, so Recharts warns about a 0×0 container in unit tests and draws no shapes. Tests assert the `sr-only` table and the panel's texts; the drawn chart is checked by the Playwright test and screenshots.
- Recharts is a sizeable dependency. Revisit if the dashboard needs many more points than an SVG can draw smoothly (canvas), or if bundle size becomes a concern (code-split the dashboard route).
