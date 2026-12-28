import type { ExternalNavigator } from "../ports/external-navigator";

const PAGE_BROUGHT_BACK = "pageshow";

export class BrowserExternalNavigator implements ExternalNavigator {
    leaveTo(url: string): Promise<void> {
        const { promise, resolve } = Promise.withResolvers<void>();
        window.addEventListener(PAGE_BROUGHT_BACK, () => resolve(), { once: true });
        window.location.assign(url);
        return promise;
    }
}
