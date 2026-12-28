const IMAGE_HOSTS = [
    "https://community.akamai.steamstatic.com",
    "https://cdn.steamstatic.com",
    "https://raw.githubusercontent.com/ByMykel/",
];
const POLICY = /Content-Security-Policy "(.+)"/;
const POLICY_SEPARATOR = "; ";
const LINE_START = /^\s+/gm;

const caddyfile = await Bun.file(new URL("../../web/Caddyfile", import.meta.url)).text();
const directives = caddyfile.replace(LINE_START, "");
const policy = (POLICY.exec(directives)?.[1] ?? "").split(POLICY_SEPARATOR);

describe("Caddyfile", () => {
    it("Should serve the app only at the public host name", () => {
        expect(directives).toContain("http:// {\nabort\n}");
        expect(directives).toContain("https:// {\nabort\n}");
        expect(directives).toContain("https://{$PUBLIC_HOST} {\nimport security_headers\n");
    });

    it("Should refuse a large request before it reaches the bot", () => {
        expect(directives).toContain(
            "handle_path /bot-api/* {\nrequest_body {\nmax_size 1MB\n}\nreverse_proxy bot:3000\n}",
        );
    });

    it("Should run only the app's own scripts and never inside another page", () => {
        expect(policy).toContain("default-src 'none'");
        expect(policy).toContain("script-src 'self'");
        expect(policy).toContain("frame-ancestors 'none'");
    });

    it("Should show the images of the catalog", () => {
        expect(policy).toContain(["img-src 'self' data:", ...IMAGE_HOSTS].join(" "));
    });

    it.each([
        'Strict-Transport-Security "max-age=31536000"',
        "X-Content-Type-Options nosniff",
        "X-Frame-Options DENY",
        "Referrer-Policy same-origin",
    ])("Should send the header %s", (header) => {
        expect(directives).toContain(header);
    });
});
