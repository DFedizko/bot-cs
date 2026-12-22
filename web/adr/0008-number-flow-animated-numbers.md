# ADR-0008: NumberFlow for animated numbers

- **Date:** 2026-12-21
- **Status:** Accepted
- **Deciders:** DFedizko

## Context

The dashboard's cards (average return, cycle time, realized profit, average daily return, money in open trades, credited trades) must animate their numbers when the period changes. A hand-written count-up animates through every intermediate value, re-renders on each frame, and has to handle locale formatting, signs, prefixes and reduced motion itself. The `pick-ui-library` skill names NumberFlow for animated numbers. It animates each digit, formats with `Intl.NumberFormat` in the locale it is given and respects `prefers-reduced-motion`.

## Decision

- We will animate numbers with **`@number-flow/react`**, used directly in views, like our other UI foundation pieces.
- We will keep **the numbers and their formats in `model/`**: a card holds its parts (`{ value, format, prefix, suffix }`) and a formatted `text`, so the view only hands the parts to NumberFlow. The cycle time is two parts ("15d" and "4h").
- We will **hide NumberFlow from assistive technology** (`aria-hidden`) and render the formatted text in an `sr-only` span beside it. NumberFlow names itself through `ElementInternals`, which screen readers and happy-dom don't read the same way, so the text is what users and tests read.

## Consequences

- Numbers animate digit by digit and stay still under reduced motion. They are formatted in `en-US`, like every other amount in the app.
- Each animated figure is rendered twice (animated and as text); the model keeps both in step.
- NumberFlow accepts only the `standard` and `compact` notations, so the model's format type narrows `notation` to those.
- Revisit if the custom element causes trouble with SSR or another renderer.
