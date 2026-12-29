import { QueryClientProvider } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { ReactNode } from "react";
import { AccountsHttpService, AccountsServiceProvider } from "@/features/accounts";
import {
    BrowserExternalNavigator,
    ExternalNavigatorProvider,
    SessionHttpService,
    SessionServiceProvider,
} from "@/features/auth";
import type { ExternalNavigator } from "@/features/auth";
import {
    BrowserUserCalendar,
    DashboardHttpService,
    DashboardServiceProvider,
    UserCalendarProvider,
} from "@/features/dashboard";
import type { UserCalendar } from "@/features/dashboard";
import { BrowserClock, ClockProvider, TradesHttpService, TradesServiceProvider } from "@/features/trades";
import type { Clock } from "@/features/trades";
import {
    AddWantedItemStoreProvider,
    CatalogHttpService,
    CatalogServiceProvider,
    EditWantedItemStoreProvider,
    RemoveWantedItemStoreProvider,
    WantedItemsHttpService,
    WantedItemsServiceProvider,
    useAddWantedItemStore,
    useEditWantedItemStore,
    useRemoveWantedItemStore,
} from "@/features/wanted-items";
import { createWindowKeyboardShortcuts } from "@/shared/adapters/create-window-keyboard-shortcuts";
import { readShortcutModifier } from "@/shared/adapters/read-shortcut-modifier";
import { readSidebarCookie } from "@/shared/adapters/read-sidebar-cookie";
import { useCommandPaletteStore } from "@/shared/adapters/store/command-palette.store";
import { useCurrencyPreferenceStore } from "@/shared/adapters/store/currency-preference.store";
import { useFailedImagesStore } from "@/shared/adapters/store/failed-images.store";
import { HttpClientProvider } from "@/shared/lib/http/http-client";
import type { HttpClient } from "@/shared/lib/http/http-client";
import { KeyboardShortcutsProvider } from "@/shared/lib/keyboard/keyboard-shortcuts";
import { ShortcutPlatformProvider } from "@/shared/lib/keyboard/shortcut-platform";
import type { ShortcutPlatform } from "@/shared/lib/keyboard/shortcut-platform";
import { SidebarPreferenceProvider } from "@/shared/lib/sidebar/sidebar-preference";
import { CommandPaletteStoreProvider } from "@/shared/lib/store/command-palette.store";
import { CurrencyPreferenceStoreProvider } from "@/shared/lib/store/currency-preference.store";
import { FailedImagesStoreProvider } from "@/shared/lib/store/failed-images.store";
import { AuctionsProviders } from "./auctions-providers";
import type { AuctionsDependencies } from "./auctions-providers";

export type AppDependencies = AuctionsDependencies & {
    queryClient: QueryClient;
    httpClient: HttpClient;
    shortcutPlatform?: ShortcutPlatform;
    userCalendar?: UserCalendar;
    clock?: Clock;
    externalNavigator?: ExternalNavigator;
};

type AppProvidersProps = AppDependencies & { children: ReactNode };

const sidebarPreference = { readOpen: () => readSidebarCookie() };
const browserShortcutPlatform: ShortcutPlatform = { readModifier: () => readShortcutModifier() };
const keyboardShortcuts = createWindowKeyboardShortcuts();
const browserUserCalendar = new BrowserUserCalendar();
const browserClock = new BrowserClock();
const browserExternalNavigator = new BrowserExternalNavigator();

export function AppProviders({
    queryClient,
    httpClient,
    shortcutPlatform = browserShortcutPlatform,
    userCalendar = browserUserCalendar,
    clock = browserClock,
    externalNavigator = browserExternalNavigator,
    children,
    ...auctions
}: AppProvidersProps) {
    const [sessionService] = useState(() => new SessionHttpService(httpClient));
    const [accountsService] = useState(() => new AccountsHttpService(httpClient));
    const [wantedItemsService] = useState(() => new WantedItemsHttpService(httpClient));
    const [catalogService] = useState(() => new CatalogHttpService(httpClient));
    const [tradesService] = useState(() => new TradesHttpService(httpClient));
    const [dashboardService] = useState(() => new DashboardHttpService(httpClient));
    return (
        <QueryClientProvider client={queryClient}>
            <HttpClientProvider value={httpClient}>
                <CurrencyPreferenceStoreProvider value={useCurrencyPreferenceStore}>
                    <FailedImagesStoreProvider value={useFailedImagesStore}>
                        <CommandPaletteStoreProvider value={useCommandPaletteStore}>
                            <SidebarPreferenceProvider value={sidebarPreference}>
                                <ShortcutPlatformProvider value={shortcutPlatform}>
                                    <KeyboardShortcutsProvider value={keyboardShortcuts}>
                                        <AccountsServiceProvider value={accountsService}>
                                            <WantedItemsServiceProvider value={wantedItemsService}>
                                                <CatalogServiceProvider value={catalogService}>
                                                    <AddWantedItemStoreProvider value={useAddWantedItemStore}>
                                                        <RemoveWantedItemStoreProvider value={useRemoveWantedItemStore}>
                                                            <EditWantedItemStoreProvider value={useEditWantedItemStore}>
                                                                <TradesServiceProvider value={tradesService}>
                                                                    <DashboardServiceProvider value={dashboardService}>
                                                                        <UserCalendarProvider value={userCalendar}>
                                                                            <SessionServiceProvider
                                                                                value={sessionService}
                                                                            >
                                                                                <ExternalNavigatorProvider
                                                                                    value={externalNavigator}
                                                                                >
                                                                                    <ClockProvider value={clock}>
                                                                                        <AuctionsProviders
                                                                                            {...auctions}
                                                                                            httpClient={httpClient}
                                                                                        >
                                                                                            {children}
                                                                                        </AuctionsProviders>
                                                                                    </ClockProvider>
                                                                                </ExternalNavigatorProvider>
                                                                            </SessionServiceProvider>
                                                                        </UserCalendarProvider>
                                                                    </DashboardServiceProvider>
                                                                </TradesServiceProvider>
                                                            </EditWantedItemStoreProvider>
                                                        </RemoveWantedItemStoreProvider>
                                                    </AddWantedItemStoreProvider>
                                                </CatalogServiceProvider>
                                            </WantedItemsServiceProvider>
                                        </AccountsServiceProvider>
                                    </KeyboardShortcutsProvider>
                                </ShortcutPlatformProvider>
                            </SidebarPreferenceProvider>
                        </CommandPaletteStoreProvider>
                    </FailedImagesStoreProvider>
                </CurrencyPreferenceStoreProvider>
            </HttpClientProvider>
        </QueryClientProvider>
    );
}
