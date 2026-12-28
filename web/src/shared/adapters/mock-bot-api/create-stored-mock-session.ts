import type { MockSession, MockSignIn } from "./create-mock-session";

const STORAGE_KEY = "mock-bot-api:sign-in";
const SIGN_INS: ReadonlyArray<MockSignIn> = ["signed-in", "signed-out", "refused"];
const SIGNED_IN: MockSignIn = "signed-in";

export const createStoredMockSession = (storage: Storage): MockSession => ({
    read: () => SIGN_INS.find((signIn) => signIn === storage.getItem(STORAGE_KEY)) ?? SIGNED_IN,
    change: (signIn) => storage.setItem(STORAGE_KEY, signIn),
});
