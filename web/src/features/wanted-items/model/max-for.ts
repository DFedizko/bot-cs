import type { Currency } from "@/shared/model/currency/currency";

export type MaxFor = { type: "percentage"; value: number } | { type: "value"; value: number; currency: Currency };
