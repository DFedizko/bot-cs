import type { ItemInspection } from "@/contexts/shared-kernel/domain/item-inspection";

export const itemInspection = (overrides: Partial<ItemInspection> = {}): ItemInspection => ({
    patternNumber: 412,
    wearFloat: 0.015625953674316406,
    paintIndex: 419,
    ...overrides,
});

export const notInspected = (): Omit<ItemInspection, "wearFloat"> => ({ patternNumber: null, paintIndex: null });
