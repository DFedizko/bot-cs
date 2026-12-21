import z from "zod";
import type { Clock } from "@/packages/application/clock";
import type { ProfitOverTimeInput } from "../../infrastructure/controllers/profit-over-time.http-controller";
import { checkPeriod, periodShape } from "./dashboard-period.fields";

export const showProfitOverTimeSchema = (clock: Clock): z.ZodType<ProfitOverTimeInput> =>
    z.object(periodShape).superRefine(checkPeriod(clock));
