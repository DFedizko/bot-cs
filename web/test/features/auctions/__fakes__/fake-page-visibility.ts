import type { PageVisibility } from "@/features/auctions/view-model/ports/page-visibility";

export class FakePageVisibility implements PageVisibility {
    private visible = true;
    private readonly listeners = new Set<() => void>();

    readonly isVisible = () => this.visible;

    readonly subscribe = (onChange: () => void) => {
        this.listeners.add(onChange);
        return () => this.listeners.delete(onChange);
    };

    show(visible: boolean): void {
        this.visible = visible;
        this.listeners.forEach((listener) => listener());
    }
}
