import { StartupUrls } from "@/composition-root/startup-urls";

const HTTP_PORT = 3000;
const SERVER_URL = "https://bot.example.com";
const OBSERVABILITY_URL = "https://logs.example.com/grafana";
const WITH_DOCS = true;
const WITHOUT_DOCS = false;

describe("StartupUrls", () => {
    it("Should default to localhost, with the http port and the Compose file's Grafana port", () => {
        const urls = StartupUrls.of({ HTTP_PORT }, WITH_DOCS);

        expect(urls).toMatchObject({
            server: "http://localhost:3000",
            docs: "http://localhost:3000/docs",
            observability: "http://localhost:3300",
        });
    });

    it("Should use the configured hosts", () => {
        const urls = StartupUrls.of({ HTTP_PORT, SERVER_URL, OBSERVABILITY_URL }, WITH_DOCS);

        expect(urls).toMatchObject({
            server: SERVER_URL,
            docs: `${SERVER_URL}/docs`,
            observability: OBSERVABILITY_URL,
        });
    });

    it("Should have no docs url when the docs are not served", () => {
        const urls = StartupUrls.of({ HTTP_PORT }, WITHOUT_DOCS);

        expect(urls.docs).toBeUndefined();
    });

    it("Should join the docs path to a server url that ends with a slash", () => {
        const urls = StartupUrls.of({ HTTP_PORT, SERVER_URL: `${SERVER_URL}/bot/` }, WITH_DOCS);

        expect(urls.docs).toBe(`${SERVER_URL}/bot/docs`);
    });

    it("Should never show the username, password or token of a configured url", () => {
        const secretUrl = "https://user:password@bot.example.com/bot?token=secret#access_token=secret";

        const urls = StartupUrls.of({ HTTP_PORT, SERVER_URL: secretUrl, OBSERVABILITY_URL: secretUrl }, WITH_DOCS);

        expect(urls).toMatchObject({
            server: "https://bot.example.com/bot",
            docs: "https://bot.example.com/bot/docs",
            observability: "https://bot.example.com/bot",
        });
    });

    it("Should keep the whole observability url for the health check", () => {
        const secretUrl = "https://user:password@logs.example.com";

        const urls = StartupUrls.of({ HTTP_PORT, OBSERVABILITY_URL: secretUrl }, WITH_DOCS);

        expect(urls.probed).toBe(secretUrl);
    });
});
