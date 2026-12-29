import type { ComponentProps } from "react";
import { cn } from "@/shared/lib/cn";
import { AppMenuButton } from "./app-menu-button";

export function AppTopbar({ className, children, ...props }: ComponentProps<"header">) {
    return (
        <header
            className={cn(
                "flex h-14 shrink-0 items-center gap-1 border-b border-line px-3 md:gap-3 md:px-4 lg:pl-6",
                className,
            )}
            {...props}
        >
            <AppMenuButton />
            {children}
        </header>
    );
}
