import z from "zod";
import { RETURN_OUTSIDE_APP, SIGN_IN_START_EXAMPLE } from "@/packages/infrastructure/auth/auth.route-docs";
import type { SignInStart } from "@/packages/infrastructure/auth/sign-in-flow";

const ANY_ORIGIN = "https://app.invalid";
const PATH_START = "/";

const staysInsideApp = (path: string): boolean =>
    path.startsWith(PATH_START) && URL.parse(path, ANY_ORIGIN)?.origin === ANY_ORIGIN;

export const startSignInSchema = z.object({
    returnTo: z
        .string()
        .refine(staysInsideApp, RETURN_OUTSIDE_APP)
        .meta({
            description: "The page of the app to come back to, as a path",
            examples: [SIGN_IN_START_EXAMPLE.returnTo],
        }),
}) satisfies z.ZodType<SignInStart>;
