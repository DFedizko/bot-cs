import type { PageVisibility } from "../ports/page-visibility";

export class BrowserPageVisibility implements PageVisibility {
    private static readonly EVENT = "visibilitychange";
    private static readonly VISIBLE = "visible";

    readonly isVisible = () => document.visibilityState === BrowserPageVisibility.VISIBLE;

    readonly subscribe = (onChange: () => void) => {
        document.addEventListener(BrowserPageVisibility.EVENT, onChange);
        return () => document.removeEventListener(BrowserPageVisibility.EVENT, onChange);
    };
}
