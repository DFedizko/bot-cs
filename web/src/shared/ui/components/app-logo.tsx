import { APP_NAME } from "@/shared/lib/app-name";
import { cn } from "@/shared/lib/cn";
import karambit from "@/shared/ui/assets/karambit.svg";

type AppLogoProps = { isCompact?: boolean };

export function AppLogo({ isCompact = false }: AppLogoProps) {
    return (
        <span role="img" aria-label={APP_NAME} className="app-logo">
            <img src={karambit} alt="" className={cn("app-logo-mark shrink-0", isCompact && "app-logo-mark-compact")} />
            <span
                className={cn(
                    "app-logo-name transition-opacity duration-200 ease-out motion-reduce:transition-none",
                    isCompact && "pointer-events-none absolute opacity-0",
                )}
            >
                {APP_NAME}
            </span>
        </span>
    );
}
