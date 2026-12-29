import type { FakeClock } from "@/__fakes__/create-fake-clock";
import type { FakeCalendarOptions } from "@/__fakes__/create-fake-user-calendar";
import type { AuctionsDependencies } from "@/app/auctions-providers";
import type { ExternalNavigator } from "@/features/auth";
import type { ShortcutModifier } from "@/shared/lib/keyboard/shortcut-modifier";

export type TestAppOptions = Partial<Omit<AuctionsDependencies, "botApiUrl">> & {
    shortcutModifier?: ShortcutModifier;
    calendar?: FakeCalendarOptions;
    clock?: FakeClock;
    externalNavigator?: ExternalNavigator;
};
