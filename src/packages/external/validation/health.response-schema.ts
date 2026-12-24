import z from "zod";
import { BOT_READY } from "@/packages/infrastructure/http/docs/health.route-doc";
import { HealthStatus, type HealthResponse } from "@/packages/infrastructure/http/health/health.response";

export const healthResponseSchema = z
    .object({
        status: z
            .enum(HealthStatus)
            .meta({ description: "Whether the bot finished starting", examples: [BOT_READY.status] }),
    })
    .meta({ examples: [BOT_READY] }) satisfies z.ZodType<HealthResponse>;
