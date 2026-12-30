import {
    ArrowRightToLine,
    ArrowUpToLine,
    Ban,
    Check,
    Clock3,
    Crosshair,
    Gavel,
    LogOut,
    Minus,
    RotateCcw,
    Tag,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { StateIcon } from "../../../model/card/card-state";

export const STATE_ICONS: Readonly<Record<StateIcon, LucideIcon>> = {
    matched: Crosshair,
    leading: ArrowUpToLine,
    outbid: RotateCcw,
    counter: Gavel,
    refused: Ban,
    won: Check,
    lost: Minus,
    left: LogOut,
    direct: ArrowRightToLine,
    waiting: Clock3,
    sold: Tag,
};
