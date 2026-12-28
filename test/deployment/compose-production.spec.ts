import compose from "../../compose.production.yaml";

type Service = {
    ports?: string[];
    volumes?: (string | { source: string; target: string })[];
    environment: Record<string, string>;
    cap_drop: string[];
    cap_add?: string[];
    security_opt: string[];
    mem_limit: string;
};
type ComposeFile = { services: { bot: Service; web: Service }; volumes: Record<string, unknown> };

const REQUIRED_HOST = /^\$\{PUBLIC_HOST:\?.+\}$/;
const REQUIRED_URL = /^https:\/\/\$\{PUBLIC_HOST:\?.+\}$/;
const CERTIFICATES = "certificates";

const { services, volumes } = compose as unknown as ComposeFile;

describe("Production compose file", () => {
    it("Should publish no port of the bot", () => {
        expect(services.bot.ports).toBeUndefined();
    });

    it("Should publish only the http and https ports of the web app, on high ports inside", () => {
        expect(services.web.ports).toEqual(["80:8080", "443:8443"]);
    });

    it("Should refuse to start either app without the public host name", () => {
        expect(services.web.environment.PUBLIC_HOST).toMatch(REQUIRED_HOST);
        expect(services.bot.environment.PUBLIC_URL).toMatch(REQUIRED_URL);
    });

    it("Should keep the certificates in a volume", () => {
        expect(services.web.volumes).toEqual([`${CERTIFICATES}:/data`]);
        expect(volumes).toHaveProperty(CERTIFICATES);
    });

    it.each(["bot", "web"] as const)("Should give the %s container no extra privilege and a memory limit", (name) => {
        const { cap_drop, cap_add, security_opt, mem_limit } = services[name];

        expect({ cap_drop, cap_add, security_opt }).toEqual({
            cap_drop: ["ALL"],
            cap_add: undefined,
            security_opt: ["no-new-privileges:true"],
        });
        expect(mem_limit).toBeString();
    });
});
