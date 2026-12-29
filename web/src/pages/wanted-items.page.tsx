import { useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { CurrencyPickerScreen } from "@/features/currency";
import { WantedItemsScreen } from "@/features/wanted-items";
import type { SearchChangeOptions, WantedItemsSearch } from "@/features/wanted-items";
import { useShortcutModifier } from "@/shared/hooks/useShortcutModifier";
import { COMMAND_PALETTE_KEY } from "@/shared/lib/keyboard/command-palette-key";
import { toAriaShortcut } from "@/shared/lib/keyboard/to-aria-shortcut";
import { useCommandPaletteStore } from "@/shared/lib/store/command-palette.store";
import { Button } from "@/shared/ui/components/button";
import { ShortcutKbd } from "@/shared/ui/components/shortcut-kbd";
import { AppTopbar, AppTopbarTitle } from "@/shared/ui/layouts/app-topbar";

const WANTED_ITEMS_ROUTE = "/accounts/$accountId/wanted-items";

export function WantedItemsPage() {
    const { accountId } = useParams({ from: WANTED_ITEMS_ROUTE });
    const search = useSearch({ from: WANTED_ITEMS_ROUTE });
    const navigate = useNavigate({ from: WANTED_ITEMS_ROUTE });
    const setPaletteOpen = useCommandPaletteStore((state) => state.setOpen);
    const shortcutModifier = useShortcutModifier();
    const changeSearch = (next: WantedItemsSearch, options: SearchChangeOptions = {}) =>
        void navigate({ search: next, replace: options.replace });
    return (
        <>
            <AppTopbar>
                <AppTopbarTitle>Wanted items</AppTopbarTitle>
                <CurrencyPickerScreen />
                <Button
                    aria-keyshortcuts={toAriaShortcut(shortcutModifier, COMMAND_PALETTE_KEY)}
                    onClick={() => setPaletteOpen(true)}
                >
                    <Plus data-icon="inline-start" aria-hidden />
                    <span>
                        Add<span className="max-sm:sr-only"> wanted item</span>
                    </span>
                    <ShortcutKbd
                        aria-hidden
                        className="max-sm:hidden"
                        modifier={shortcutModifier}
                        shortcutKey={COMMAND_PALETTE_KEY}
                    />
                </Button>
            </AppTopbar>
            <WantedItemsScreen accountId={accountId} search={search} onSearchChange={changeSearch} />
        </>
    );
}
