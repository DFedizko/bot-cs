import type { ForecastGap } from "./forecast-gap";

export const FORECAST_GAP_REASONS: Readonly<Record<ForecastGap, string>> = {
    no_credited_trade_with_cost:
        "No credited trade with a known cost in this period, so there is no return to compound yet. Pick a longer period.",
    unknown_cycle_time:
        "The credited trades have no cycle time yet, so the bot can't tell how fast the money comes back.",
};
