import { definePort } from "@/shared/lib/define-port";

const SESSION_SERVICE_PORT = "SessionService";

export interface SessionService {
    isSignedIn: () => Promise<boolean>;
    startSignIn: (returnTo: string) => Promise<string>;
    signOut: () => Promise<void>;
}

export const { Provider: SessionServiceProvider, usePort: useSessionService } =
    definePort<SessionService>(SESSION_SERVICE_PORT);
