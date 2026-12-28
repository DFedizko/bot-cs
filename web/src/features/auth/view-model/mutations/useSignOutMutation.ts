import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { SessionService } from "../ports/session.service";

const SIGN_IN_ROUTE = "/sign-in";

export function useSignOutMutation(service: SessionService) {
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    const leaveApp = async () => {
        await navigate({ to: SIGN_IN_ROUTE, replace: true });
        queryClient.removeQueries({ type: "inactive" });
    };

    return useMutation({ mutationFn: () => service.signOut(), onSuccess: leaveApp });
}
