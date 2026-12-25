import type { Container } from "inversify";
import { PUBLIC_ORIGIN } from "@/__builders__/auth-env.builder";
import { testContainer } from "@/__builders__/test-container.builder";
import { AUTHENTICATOR, BETTER_AUTH } from "@/packages/external/auth/auth.identifiers";
import { HTTP_CONTROLLER, HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { listenOnAnyPort } from "@/packages/external/http/__builders__/any-port.builder";

const CODE = "google-code";

let lastAddress = 0;

export const realSignInContainer = ({ publicUrl = PUBLIC_ORIGIN } = {}): Container => {
    const container = testContainer(undefined, undefined, { PUBLIC_URL: publicUrl });
    container.rebind(AUTHENTICATOR).toService(BETTER_AUTH);
    return container;
};

export class AuthBrowser {
    static readonly RETURN_TO = "/wanted-items?page=2";
    readonly cookies = new Map<string, string>();
    private readonly address = `203.0.113.${(lastAddress += 1)}`;

    private constructor(
        private readonly url: string,
        private readonly origin: string,
    ) {}

    static async open(container: Container, origin = PUBLIC_ORIGIN): Promise<AuthBrowser> {
        await container.getAllAsync(HTTP_CONTROLLER);
        return new AuthBrowser(`http://localhost:${listenOnAnyPort(container.get(HTTP_SERVER))}`, origin);
    }

    async send(path: string, init: RequestInit = {}): Promise<Response> {
        const cookie = [...this.cookies].map(([name, value]) => `${name}=${value}`).join("; ");
        const headers = {
            "x-forwarded-for": this.address,
            ...(cookie && { cookie }),
            ...(init.headers as Record<string, string>),
        };
        const response = await fetch(`${this.url}${path}`, { redirect: "manual", ...init, headers });
        response.headers.getSetCookie().forEach((line) => this.keepCookie(line));
        return response;
    }

    startSignIn(body: object = { returnTo: AuthBrowser.RETURN_TO }): Promise<Response> {
        const headers = { "content-type": "application/json", origin: this.origin };
        return this.send("/auth/sign-in", { method: "POST", headers, body: JSON.stringify(body) });
    }

    async startedState(): Promise<string> {
        const { url } = (await (await this.startSignIn()).json()) as { url: string };
        return new URL(url).searchParams.get("state") ?? "";
    }

    comeBack(query: Record<string, string>): Promise<Response> {
        return this.send(`/auth/callback/google?${new URLSearchParams(query)}`);
    }

    async signIn(): Promise<Response> {
        return this.comeBack({ code: CODE, state: await this.startedState() });
    }

    signOut(): Promise<Response> {
        return this.send("/auth/sign-out", { method: "POST", headers: { origin: this.origin } });
    }

    readSession(): Promise<Response> {
        return this.send("/auth/session");
    }

    private keepCookie(line: string): void {
        const [pair = "", ...attributes] = line.split("; ");
        const [name = "", value = ""] = pair.split(/=(.*)/s);
        if (attributes.includes("Max-Age=0")) this.cookies.delete(name);
        else this.cookies.set(name, value);
    }
}
