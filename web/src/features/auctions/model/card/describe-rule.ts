import type { MaxRule } from "../activity/skin-in-progress";
import { formatCoins } from "./format-coins";

const NOT_KNOWN = "Not known";
const AT_RECOMMENDED = "On the wanted list, up to the recommended price";

export function describeRule(rule: MaxRule | null): string {
    if (!rule) return NOT_KNOWN;
    const value = Number(rule.value);
    if (rule.type === "value") return `On the wanted list, up to ${formatCoins(value)}`;
    if (value === 0) return AT_RECOMMENDED;
    return `On the wanted list, up to ${Math.abs(value)}% ${value < 0 ? "below" : "above"} the recommended price`;
}
