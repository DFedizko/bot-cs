import { RotateCw } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/shared/ui/components/button";

type PanelErrorProps = { children: ReactNode; onRetry: () => void };

export function PanelError({ children, onRetry }: PanelErrorProps) {
    return (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 text-center">
            <p role="alert" className="text-body text-muted">
                {children}
            </p>
            <Button variant="secondary" onClick={onRetry}>
                <RotateCw data-icon="inline-start" aria-hidden />
                Try again
            </Button>
        </div>
    );
}
