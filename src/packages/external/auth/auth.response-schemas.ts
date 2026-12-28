import z from "zod";
import { SESSION_EXAMPLE, SIGN_IN_URL_EXAMPLE } from "@/packages/infrastructure/auth/auth.route-docs";
import type { Session } from "@/packages/infrastructure/auth/authenticator";
import type { SignInUrl } from "@/packages/infrastructure/auth/sign-in-flow";

export const signInUrlSchema = z
    .object({ url: z.url().meta({ description: "The Google page to open", examples: [SIGN_IN_URL_EXAMPLE.url] }) })
    .meta({ examples: [SIGN_IN_URL_EXAMPLE] }) satisfies z.ZodType<SignInUrl>;

export const sessionSchema = z
    .object({
        expiresAt: z.int().meta({
            description: "When the session ends, in epoch milliseconds",
            examples: [SESSION_EXAMPLE.expiresAt],
        }),
    })
    .meta({ examples: [SESSION_EXAMPLE] }) satisfies z.ZodType<Session>;
