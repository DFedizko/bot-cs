export type VirtualSlot = { index: number; start: number; size: number };

export type VirtualRow<TItem> = VirtualSlot & { item: TItem | null; failed: boolean };
