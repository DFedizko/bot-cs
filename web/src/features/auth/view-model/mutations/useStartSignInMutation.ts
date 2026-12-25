import { useMutation } from "@tanstack/react-query";
import type { ExternalNavigator } from "../ports/external-navigator";
import type { SessionService } from "../ports/session.service";

export function useStartSignInMutation(service: SessionService, navigator: ExternalNavigator) {
    return useMutation({
        mutationFn: async (returnTo: string) => navigator.leaveTo(await service.startSignIn(returnTo)),
    });
}
