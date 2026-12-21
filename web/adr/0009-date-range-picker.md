# ADR-0009: react-day-picker for the custom period

- **Date:** 2026-12-21
- **Status:** Accepted
- **Deciders:** DFedizko

## Context

The dashboard's custom period lets the user pick a start and an end with date, hour and minute, never in the future, with the week starting on the user's locale's first day. The `pick-ui-library` skill names no date picker. shadcn's `calendar` component is built on react-day-picker (with date-fns), and its `range` mode, `disabled` matcher, `weekStartsOn` and accessible day buttons cover the need. A native `<input type="datetime-local">` pair can't show a range, looks different in every browser and can't follow the tokens. Writing our own calendar grid would mean reimplementing keyboard navigation and month paging.

## Decision

- We will pick dates with **react-day-picker 10**, through a lean, token-styled `Calendar` in `shared/ui/components/calendar.tsx`, shown in base-ui's `Popover` (`shared/ui/components/popover.tsx`).
- We will pick **hours and minutes with native `<input type="time">`** fields beside the calendar, without a `max`: future days are disabled in the calendar, and a time later than now is refused by the model's check (`checkCustomPeriod`), which says why and disables Apply.
- We will keep **range picking rules in `model/`** (`pickRangeDay`: a click after a full range starts a new one, a day before the start swaps the ends), so the calendar is only told what is selected.
- We will read **the locale's first day of the week** through a `UserCalendar` port (`Intl.Locale#getWeekInfo`, with Monday as the fallback), next to the current time and the IANA time zone, so tests bind a fake.

## Consequences

- One accessible, keyboard-friendly calendar for every future date need, styled with the tokens.
- date-fns comes in as react-day-picker's peer; the app's own date rules stay on `Date` and `Intl` in `model/`.
- happy-dom empties a time input whose value is above its `max`, which is one more reason the future is refused by the model and not by the input.
- Revisit if we need time-zone pickers or recurring ranges.
