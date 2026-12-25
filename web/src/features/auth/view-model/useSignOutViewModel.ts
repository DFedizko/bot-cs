import { useSignOutMutation } from "./mutations/useSignOutMutation";
import { useSessionService } from "./ports/session.service";

export type SignOutViewModel = { isSigningOut: boolean; hasFailed: boolean; signOut: () => void };

export function useSignOutViewModel(): SignOutViewModel {
    const { isPending, isError, mutate } = useSignOutMutation(useSessionService());

    const signOut = () => {
        if (!isPending) mutate();
    };

    return { isSigningOut: isPending, hasFailed: isError, signOut };
}
