import type { ExternalNavigator } from "@/features/auth";

export type FakeExternalNavigator = ExternalNavigator & {
    readonly visited: ReadonlyArray<string>;
    comeBack: () => void;
};

export function createFakeExternalNavigator(): FakeExternalNavigator {
    const visited: Array<string> = [];
    const { promise, resolve } = Promise.withResolvers<void>();
    return {
        visited,
        comeBack: () => resolve(),
        leaveTo: (url) => {
            visited.push(url);
            return promise;
        },
    };
}
