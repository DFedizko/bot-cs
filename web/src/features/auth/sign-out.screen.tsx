import { useSignOutViewModel } from "./view-model/useSignOutViewModel";
import { SignOutView } from "./view/sign-out.view";

export function SignOutScreen() {
    return <SignOutView {...useSignOutViewModel()} />;
}
