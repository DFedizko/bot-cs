const CATALOG_LIST_HEIGHT = 384;
const CATALOG_LIST = "[cmdk-list]";
const SIZED_CONTENT = "[style*='height']";
const NO_LAYOUT = 0;
const SCROLL_EVENT = "scroll";

const happyDomScrollTo = Element.prototype.scrollTo;

const contentHeightOf = (list: HTMLElement) =>
    Math.max(
        CATALOG_LIST_HEIGHT,
        Number.parseFloat(list.querySelector<HTMLElement>(SIZED_CONTENT)?.style.height ?? ""),
    );

const layOut = (property: "clientHeight" | "scrollHeight", heightOf: (list: HTMLElement) => number) =>
    Object.defineProperty(HTMLElement.prototype, property, {
        configurable: true,
        get(this: HTMLElement) {
            return this.matches(CATALOG_LIST) ? heightOf(this) : NO_LAYOUT;
        },
    });

layOut("clientHeight", () => CATALOG_LIST_HEIGHT);
layOut("scrollHeight", (list) => contentHeightOf(list) || CATALOG_LIST_HEIGHT);

Element.prototype.scrollTo = function scrollLikeBrowsers(this: Element, ...position: Parameters<Element["scrollTo"]>) {
    happyDomScrollTo.apply(this, position);
    queueMicrotask(() => this.dispatchEvent(new Event(SCROLL_EVENT)));
} as Element["scrollTo"];
