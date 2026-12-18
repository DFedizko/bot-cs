import z from "zod";
import type { Clock } from "@/packages/application/clock";
import type { TradesSummaryInput } from "../../infrastructure/controllers/trades-summary.http-controller";
import { checkPeriod, periodShape } from "./dashboard-period.fields";

export const summarizeTradesSchema = (clock: Clock): z.ZodType<TradesSummaryInput> =>
    z.object(periodShape).superRefine(checkPeriod(clock));
