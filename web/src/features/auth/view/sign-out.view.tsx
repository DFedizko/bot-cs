import { LogOut } from "lucide-react";
import { AppSidebarAction, NAV_ICON_STROKE } from "@/shared/ui/layouts/app-sidebar";
import type { SignOutViewModel } from "../view-model/useSignOutViewModel";

export function SignOutView({ isSigningOut, hasFailed, signOut }: SignOutViewModel) {
    return (
        <AppSidebarAction
            label={hasFailed ? "Try to sign out again" : "Sign out"}
            alert={hasFailed ? "Couldn't sign out" : undefined}
            isBusy={isSigningOut}
            onClick={signOut}
        >
            <LogOut aria-hidden strokeWidth={NAV_ICON_STROKE} />
        </AppSidebarAction>
    );
}
