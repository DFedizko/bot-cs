import type { SignInProblem } from "../model/sign-in-problem";
import { toSignInProblem } from "../model/to-sign-in-problem";
import { toStartProblem } from "../model/to-start-problem";
import type { SignInSearch } from "../model/validate-sign-in-search";
import { useStartSignInMutation } from "./mutations/useStartSignInMutation";
import { useExternalNavigator } from "./ports/external-navigator";
import { useSessionService } from "./ports/session.service";
import { useSessionQuery } from "./queries/useSessionQuery";

export type SignInViewModel = {
    status: "checking" | "signed-in" | "signed-out";
    returnTo: string;
    isLeaving: boolean;
    problem: SignInProblem | null;
    signIn: () => void;
};

export function useSignInViewModel({ returnTo, error }: SignInSearch): SignInViewModel {
    const service = useSessionService();
    const session = useSessionQuery(service);
    const start = useStartSignInMutation(service, useExternalNavigator());

    const findProblem = (): SignInProblem | null => {
        if (start.isPending) return null;
        if (start.isError) return toStartProblem(start.error);
        return session.isError ? "unavailable" : toSignInProblem(error);
    };

    const signIn = () => {
        if (!start.isPending) start.mutate(returnTo);
    };

    const signedInStatus = session.data ? "signed-in" : "signed-out";
    return {
        status: session.isPending ? "checking" : signedInStatus,
        returnTo,
        isLeaving: start.isPending,
        problem: findProblem(),
        signIn,
    };
}
