import { CircleAlert } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import type { SignInProblem } from "../../model/sign-in-problem";
import { SIGN_IN_PROBLEMS } from "./sign-in-problems";

type SignInMessageProps = { isLeaving: boolean; problem: SignInProblem | null };

export function SignInMessage({ isLeaving, problem }: SignInMessageProps) {
    return (
        <div className="absolute inset-x-0 top-full pt-4">
            <p role="status" className="text-helper text-muted">
                {isLeaving && "Opening Google…"}
            </p>
            {problem && (
                <div role="alert" className="flex flex-col gap-1">
                    <p className="flex items-center gap-2 text-body font-medium text-ink">
                        <CircleAlert
                            aria-hidden
                            className={cn("size-4 shrink-0", problem === "cancelled" ? "text-muted" : "text-danger")}
                        />
                        {SIGN_IN_PROBLEMS[problem].title}
                    </p>
                    <p className="text-helper text-pretty text-muted">{SIGN_IN_PROBLEMS[problem].detail}</p>
                </div>
            )}
        </div>
    );
}
