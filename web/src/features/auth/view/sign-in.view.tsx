import { Navigate } from "@tanstack/react-router";
import { APP_NAME } from "@/shared/lib/app-name";
import type { SignInViewModel } from "../view-model/useSignInViewModel";
import { GoogleButton } from "./components/google-button";
import { RarityReel } from "./components/rarity-reel";
import { SignInMessage } from "./components/sign-in-message";

export function SignInView({ status, returnTo, isLeaving, problem, signIn }: SignInViewModel) {
    if (status === "checking") return null;
    if (status === "signed-in") return <Navigate to={returnTo} href={returnTo} replace />;
    return (
        <main className="flex min-h-svh flex-col items-center justify-center gap-8 overflow-hidden py-8">
            <RarityReel isSpinning={isLeaving} />
            <div className="flex w-full max-w-96 flex-col items-center gap-6 px-6 text-center">
                <div className="flex flex-col gap-2">
                    <h1 className="text-page-title font-mono text-ink">{APP_NAME}</h1>
                    <p className="text-body text-balance text-muted">
                        Watches CS2 skin auctions and bids within the limits you set.
                    </p>
                </div>
                <GoogleButton isBusy={isLeaving} onClick={signIn} />
                <SignInMessage isLeaving={isLeaving} problem={problem} />
            </div>
        </main>
    );
}
