import { WsClientSocketIoAdapter } from "@/packages/external/web-socket/client/ws-client.socket-io-adapter";

const NOBODY_LISTENS = "ws://localhost:1";
const EXPECTED_ATTEMPTS = [1, 2];
const FAST = { reconnectionDelay: 1, reconnectionDelayMax: 1, transports: ["websocket"] };

describe("WsClientSocketIoAdapter: reconnection", () => {
    it("Should tell the number of each try to reconnect", async () => {
        const client = new WsClientSocketIoAdapter(NOBODY_LISTENS, FAST);
        const attempts: number[] = [];

        await new Promise<void>((resolve) =>
            client.on<number>("reconnect_attempt", (attempt) => {
                attempts.push(attempt);
                if (attempts.length === EXPECTED_ATTEMPTS.length) resolve();
            }),
        );
        client.close();

        expect(attempts).toEqual(EXPECTED_ATTEMPTS);
    });
});
