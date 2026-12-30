import { definePort } from "@/shared/lib/define-port";

const PAGE_VISIBILITY_PORT = "PageVisibility";

export interface PageVisibility {
    isVisible: () => boolean;
    subscribe: (onChange: () => void) => () => void;
}

export const { Provider: PageVisibilityProvider, usePort: usePageVisibility } =
    definePort<PageVisibility>(PAGE_VISIBILITY_PORT);
