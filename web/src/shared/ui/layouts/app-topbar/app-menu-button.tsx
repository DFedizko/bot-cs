import { Menu } from "lucide-react";
import { Button } from "@/shared/ui/components/button";
import { useSidebar } from "@/shared/ui/components/sidebar";

export function AppMenuButton() {
    const { openMobile, setOpenMobile } = useSidebar();
    return (
        <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Open menu"
            aria-haspopup="dialog"
            aria-expanded={openMobile}
            onClick={() => setOpenMobile(true)}
            className="md:hidden"
        >
            <Menu aria-hidden />
        </Button>
    );
}
