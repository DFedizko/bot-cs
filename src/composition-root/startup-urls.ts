import { ApiReferenceHttpController } from "@/packages/infrastructure/http/docs/api-reference.http-controller";

type UrlSettings = Pick<AppEnv, "HTTP_PORT" | "SERVER_URL" | "OBSERVABILITY_URL">;

const LOCAL_ORIGIN = "http://localhost";
const TRAILING_SLASHES = /\/+$/;

export class StartupUrls {
    static readonly DEFAULT_OBSERVABILITY = `${LOCAL_ORIGIN}:3300`;

    private constructor(
        readonly server: string,
        readonly docs: string | undefined,
        readonly observability: string,
        readonly probed: string,
    ) {}

    static of(settings: UrlSettings, servesDocs: boolean): StartupUrls {
        const server = this.withoutSecrets(settings.SERVER_URL ?? `${LOCAL_ORIGIN}:${settings.HTTP_PORT}`);
        const docs = servesDocs ? `${server}${ApiReferenceHttpController.PATH}` : undefined;
        const probed = settings.OBSERVABILITY_URL ?? this.DEFAULT_OBSERVABILITY;
        return new StartupUrls(server, docs, this.withoutSecrets(probed), probed);
    }

    private static withoutSecrets(url: string): string {
        const { origin, pathname } = new URL(url);
        return `${origin}${pathname.replace(TRAILING_SLASHES, "")}`;
    }
}
