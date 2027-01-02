import { Navigate } from "@tanstack/react-router";
import { APP_NAME } from "@/shared/lib/app-name";
import { AppLogo } from "@/shared/ui/components/app-logo";
import { SkinsAnimation } from "@/shared/ui/components/skins-animation";
import type { SignInViewModel } from "../view-model/useSignInViewModel";
import { GoogleButton } from "./components/google-button";
import { SignInMessage } from "./components/sign-in-message";

export function SignInView({ status, returnTo, isLeaving, problem, signIn }: SignInViewModel) {
    if (status === "checking") return null;
    if (status === "signed-in") return <Navigate to={returnTo} href={returnTo} replace />;
    return (
        <div className="flex h-svh min-h-140 safe-area">
            <main className="relative grid min-w-0 flex-1 place-items-center p-6">
                <div className="absolute top-6 left-6">
                    <AppLogo />
                </div>
                <div className="relative w-full max-w-90">
                    <h1 className="text-page-title">Sign in to {APP_NAME}</h1>
                    <p className="pt-2 pb-8 text-body text-muted">Use your Google account to continue.</p>
                    <GoogleButton isBusy={isLeaving} onClick={signIn} />
                    <SignInMessage isLeaving={isLeaving} problem={problem} />
                </div>
            </main>
            <SkinsAnimation
                className="my-2 mr-2 hidden w-1/2 shrink-0 rounded-lg border bg-surface split:block"
                pictureClass="top-1/2 left-1/2 size-300 max-w-none -translate-1/2"
            />
        </div>
    );
}
