import { useSearch } from "@tanstack/react-router";
import { SignInScreen } from "@/features/auth";

const SIGN_IN_ROUTE = "/sign-in";

export function SignInPage() {
    const { returnTo, error } = useSearch({ from: SIGN_IN_ROUTE });
    return <SignInScreen returnTo={returnTo} error={error} />;
}
