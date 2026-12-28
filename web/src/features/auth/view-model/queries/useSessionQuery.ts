import { useQuery } from "@tanstack/react-query";
import type { SessionService } from "../ports/session.service";

const SESSION_KEY = "session";
const NEVER_KEEP = 0;

export function useSessionQuery(service: SessionService) {
    return useQuery({
        queryKey: [SESSION_KEY],
        queryFn: () => service.isSignedIn(),
        retry: false,
        gcTime: NEVER_KEEP,
    });
}
