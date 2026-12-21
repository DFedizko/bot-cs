import type { ReactNode } from "react";

type PanelMessageProps = { title: string; children: ReactNode };

export function PanelMessage({ title, children }: PanelMessageProps) {
    return (
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
            <p className="text-heading text-ink">{title}</p>
            <p className="max-w-sm text-helper text-muted">{children}</p>
        </div>
    );
}
