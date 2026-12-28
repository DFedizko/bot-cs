import type { SignInProblem } from "../../model/sign-in-problem";

type ProblemCopy = { title: string; detail: string };

export const SIGN_IN_PROBLEMS: Readonly<Record<SignInProblem, ProblemCopy>> = {
    "not-allowed": {
        title: "This Google account can't open the app",
        detail: "Sign in again and choose the account that has access.",
    },
    cancelled: {
        title: "Sign-in was cancelled",
        detail: "Nothing changed. Sign in again when you're ready.",
    },
    failed: {
        title: "Sign-in didn't finish",
        detail: "Something went wrong on the way back from Google. Sign in again.",
    },
    unavailable: {
        title: "The bot isn't answering",
        detail: "Check that it is running, then sign in again.",
    },
    "too-many-tries": {
        title: "Too many tries in a row",
        detail: "Wait a few seconds, then sign in again.",
    },
};
