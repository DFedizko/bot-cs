import { definePort } from "@/shared/lib/define-port";

const EXTERNAL_NAVIGATOR_PORT = "ExternalNavigator";

export interface ExternalNavigator {
    leaveTo: (url: string) => Promise<void>;
}

export const { Provider: ExternalNavigatorProvider, usePort: useExternalNavigator } =
    definePort<ExternalNavigator>(EXTERNAL_NAVIGATOR_PORT);
