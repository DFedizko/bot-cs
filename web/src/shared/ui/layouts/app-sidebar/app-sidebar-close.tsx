import { X } from "lucide-react";
import { Button } from "@/shared/ui/components/button";
import { SheetClose } from "@/shared/ui/components/sheet";

export function AppSidebarClose() {
    return (
        <SheetClose render={<Button variant="ghost" size="icon-lg" aria-label="Close menu" />}>
            <X aria-hidden />
        </SheetClose>
    );
}
