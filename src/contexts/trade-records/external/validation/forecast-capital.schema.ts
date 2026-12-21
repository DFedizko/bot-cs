import z from "zod";
import type { Clock } from "@/packages/application/clock";
import type { CapitalForecastInput } from "../../infrastructure/controllers/capital-forecast.http-controller";
import { checkPeriod, forecastMonthsField, periodShape } from "./dashboard-period.fields";

export const forecastCapitalSchema = (clock: Clock): z.ZodType<CapitalForecastInput> =>
    z.object({ ...periodShape, months: forecastMonthsField }).superRefine(checkPeriod(clock));
