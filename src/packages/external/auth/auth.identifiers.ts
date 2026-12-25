import type { Authenticator } from "@/packages/infrastructure/auth/authenticator";
import type { SignInFlow } from "@/packages/infrastructure/auth/sign-in-flow";
import { identifier } from "../di/identifier";
import type { AuthenticatorBetterAuthAdapter } from "./authenticator.better-auth-adapter";

export const BETTER_AUTH = identifier<AuthenticatorBetterAuthAdapter>("BetterAuth");
export const AUTHENTICATOR = identifier<Authenticator>("Authenticator");
export const SIGN_IN_FLOW = identifier<SignInFlow>("SignInFlow");
