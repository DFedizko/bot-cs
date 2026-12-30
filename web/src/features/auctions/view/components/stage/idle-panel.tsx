import type { ReactNode } from "react";
import { SkinsAnimation } from "@/shared/ui/components/skins-animation";

type IdlePanelProps = { title: string; note: string; children?: ReactNode };

export function IdlePanel({ title, note, children }: IdlePanelProps) {
    return (
        <article
            aria-label={title}
            className="flex flex-1 shrink-0 flex-col overflow-hidden rounded-lg border border-line bg-surface"
        >
            <SkinsAnimation className="min-h-56 flex-1" pictureClass="inset-0 size-full object-cover" />
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-t border-line p-4 @xl:p-6">
                <div className="flex flex-col gap-2">
                    <h2 className="text-page-title text-ink">{title}</h2>
                    <p className="text-body text-muted">{note}</p>
                </div>
                {children}
            </div>
        </article>
    );
}
