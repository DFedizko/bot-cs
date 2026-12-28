import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import type { SearchSchemaInput } from "@tanstack/react-router";
import { DEFAULT_SIGN_IN_SEARCH, validateSignInSearch } from "@/features/auth";
import type { RawSignInSearch } from "@/features/auth";
import { SignInPage } from "@/pages/sign-in.page";

export const Route = createFileRoute("/sign-in")({
    validateSearch: (search: RawSignInSearch & SearchSchemaInput) => validateSignInSearch(search),
    search: { middlewares: [stripSearchParams(DEFAULT_SIGN_IN_SEARCH)] },
    component: SignInPage,
});
