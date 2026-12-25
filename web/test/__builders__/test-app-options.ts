import type { FakeCalendarOptions } from "@/__fakes__/create-fake-user-calendar";
import type { ExternalNavigator } from "@/features/auth";
import type { ShortcutModifier } from "@/shared/lib/keyboard/shortcut-modifier";

export type TestAppOptions = {
    shortcutModifier?: ShortcutModifier;
    calendar?: FakeCalendarOptions;
    externalNavigator?: ExternalNavigator;
};
