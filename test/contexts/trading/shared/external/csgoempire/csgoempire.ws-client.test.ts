import { CsgoempireWsClient } from "@/contexts/trading/shared/external/csgoempire/csgoempire.ws-client";
import { SELF_SIGNED_CERTIFICATE, SELF_SIGNED_KEY } from "./__mocks__/self-signed-certificate.mock";

const ANY_FREE_PORT = 0;
const USER = { id: 303119, socketToken: "socket-token" };
const CONNECTION_FAILED = "connect_error";

const startUntrustedServer = (receivedUrls: string[]) =>
    Bun.serve({
        port: ANY_FREE_PORT,
        tls: { cert: SELF_SIGNED_CERTIFICATE, key: SELF_SIGNED_KEY },
        fetch: ({ url }) => {
            receivedUrls.push(url);
            return new Response();
        },
    });

let server: ReturnType<typeof startUntrustedServer>;
let client: CsgoempireWsClient;

describe("CsgoempireWsClient", () => {
    afterEach(async () => {
        client.close();
        await server.stop(true);
    });

    it("Should not send the socket token to a server whose certificate it can't verify", async () => {
        const receivedUrls: string[] = [];
        server = startUntrustedServer(receivedUrls);
        client = new CsgoempireWsClient(USER, `wss://localhost:${server.port}/trade`);

        await new Promise((resolve) => client.on(CONNECTION_FAILED, resolve));

        expect(receivedUrls).toEqual([]);
    });
});
