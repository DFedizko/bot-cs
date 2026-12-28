import type { SignInSearch } from "./model/validate-sign-in-search";
import { useSignInViewModel } from "./view-model/useSignInViewModel";
import { SignInView } from "./view/sign-in.view";

export function SignInScreen(search: SignInSearch) {
    return <SignInView {...useSignInViewModel(search)} />;
}
