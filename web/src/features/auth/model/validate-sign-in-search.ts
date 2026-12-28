import { readReturnPath } from "./read-return-path";

export type SignInSearch = { returnTo: string; error?: string };
export type RawSignInSearch = { returnTo?: unknown; error?: unknown };

export const validateSignInSearch = ({ returnTo, error }: RawSignInSearch): SignInSearch => ({
    returnTo: readReturnPath(returnTo),
    ...(typeof error === "string" && { error }),
});
