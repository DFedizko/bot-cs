export type MockSignIn = "signed-in" | "signed-out" | "refused";

export type MockSession = { read: () => MockSignIn; change: (signIn: MockSignIn) => void };

export function createMockSession(initial: MockSignIn = "signed-in"): MockSession {
    let current = initial;
    return {
        read: () => current,
        change: (signIn) => {
            current = signIn;
        },
    };
}
