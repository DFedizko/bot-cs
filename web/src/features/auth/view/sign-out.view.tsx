import { LogOut } from "lucide-react";
import { AppSidebarAction } from "@/shared/ui/layouts/app-sidebar";
import type { SignOutViewModel } from "../view-model/useSignOutViewModel";

const ICON_STROKE = 1.7;

export function SignOutView({ isSigningOut, hasFailed, signOut }: SignOutViewModel) {
    return (
        <AppSidebarAction
            label={hasFailed ? "Try to sign out again" : "Sign out"}
            alert={hasFailed ? "Couldn't sign out" : undefined}
            disabled={isSigningOut}
            onClick={signOut}
        >
            <LogOut aria-hidden strokeWidth={ICON_STROKE} />
        </AppSidebarAction>
    );
}
