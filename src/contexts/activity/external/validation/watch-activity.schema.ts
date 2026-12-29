import z from "zod";
import { WATCH_ACTIVITY_EXAMPLE as EXAMPLE } from "../../infrastructure/docs/watch-activity.example";

const PLAIN_DIGITS = /^\d+$/;
const ACCOUNT_DESCRIPTION = "The CSGOEmpire user id of the account, in plain digits";
const TIME_ZONE_DESCRIPTION = "The IANA time zone that says when today started";
const UNKNOWN_TIME_ZONE = "Invalid time zone: expected an IANA name, such as America/Sao_Paulo";

const isTimeZone = (timeZone: string): boolean => {
    try {
        new Intl.DateTimeFormat(undefined, { timeZone });
        return true;
    } catch {
        return false;
    }
};

export const watchActivitySchema = z.object({
    accountId: z
        .string()
        .regex(PLAIN_DIGITS)
        .meta({ description: ACCOUNT_DESCRIPTION, examples: [EXAMPLE.accountId] })
        .transform(Number)
        .pipe(z.number().int().positive())
        .meta({ description: ACCOUNT_DESCRIPTION }),
    timeZone: z
        .string()
        .refine(isTimeZone, UNKNOWN_TIME_ZONE)
        .meta({ description: TIME_ZONE_DESCRIPTION, examples: [EXAMPLE.timeZone] }),
});
