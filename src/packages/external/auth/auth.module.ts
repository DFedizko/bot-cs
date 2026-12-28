import { ContainerModule, type ContainerModuleLoadOptions } from "inversify";
import type { Logger } from "@/packages/application/logger";
import {
    finishSignInDoc,
    readSessionDoc,
    signOutDoc,
    startSignInDoc,
} from "@/packages/infrastructure/auth/auth.route-docs";
import type { Authenticator } from "@/packages/infrastructure/auth/authenticator";
import { FinishSignInHttpController } from "@/packages/infrastructure/auth/finish-sign-in.http-controller";
import { ReadSessionHttpController } from "@/packages/infrastructure/auth/read-session.http-controller";
import type { SignInFlow } from "@/packages/infrastructure/auth/sign-in-flow";
import { SignOutHttpController } from "@/packages/infrastructure/auth/sign-out.http-controller";
import { StartSignInHttpController } from "@/packages/infrastructure/auth/start-sign-in.http-controller";
import type { HttpServer } from "@/packages/infrastructure/http/http-server";
import { DATABASE } from "../database/database.identifiers";
import type { DrizzleDatabase } from "../database/drizzle-database";
import { ENV, HTTP_CONTROLLER, HTTP_SERVER, LOGGER } from "../di/packages.identifiers";
import { ValidatorZodAdapter } from "../validation/validator.zod-adapter";
import { AUTHENTICATOR, BETTER_AUTH, SIGN_IN_FLOW } from "./auth.identifiers";
import { sessionSchema, signInUrlSchema } from "./auth.response-schemas";
import { AuthenticatorBetterAuthAdapter } from "./authenticator.better-auth-adapter";
import { startSignInSchema } from "./start-sign-in.schema";

export class AuthModule extends ContainerModule {
    private static readonly START_DOC = startSignInDoc(new ValidatorZodAdapter(signInUrlSchema));
    private static readonly SESSION_DOC = readSessionDoc(new ValidatorZodAdapter(sessionSchema));

    constructor() {
        super((options) => AuthModule.bindAll(options));
    }

    private static bindAll(options: ContainerModuleLoadOptions): void {
        AuthModule.bindAuthenticator(options);
        AuthModule.bindControllers(options);
    }

    private static bindAuthenticator({ bind }: ContainerModuleLoadOptions): void {
        bind(BETTER_AUTH).toResolvedValue(AuthModule.createAuthenticator, [ENV, DATABASE, LOGGER]).inSingletonScope();
        bind(AUTHENTICATOR).toService(BETTER_AUTH);
        bind(SIGN_IN_FLOW).toService(BETTER_AUTH);
    }

    private static createAuthenticator(
        env: AppEnv,
        database: DrizzleDatabase,
        logger: Logger,
    ): AuthenticatorBetterAuthAdapter {
        const settings = {
            publicUrl: env.PUBLIC_URL,
            secret: env.AUTH_SECRET,
            googleClientId: env.GOOGLE_OAUTH_CLIENT_ID,
            googleClientSecret: env.GOOGLE_OAUTH_CLIENT_SECRET,
            allowedEmail: env.ALLOWED_EMAIL,
        };
        return new AuthenticatorBetterAuthAdapter(settings, database, logger);
    }

    private static bindControllers({ bind }: ContainerModuleLoadOptions): void {
        bind(HTTP_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, flow: SignInFlow) =>
                    new StartSignInHttpController(
                        http,
                        flow,
                        new ValidatorZodAdapter(startSignInSchema),
                        AuthModule.START_DOC,
                    ),
                [HTTP_SERVER, SIGN_IN_FLOW],
            )
            .inSingletonScope();
        bind(HTTP_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, flow: SignInFlow) => new FinishSignInHttpController(http, flow, finishSignInDoc),
                [HTTP_SERVER, SIGN_IN_FLOW],
            )
            .inSingletonScope();
        bind(HTTP_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, authenticator: Authenticator) =>
                    new ReadSessionHttpController(http, authenticator, AuthModule.SESSION_DOC),
                [HTTP_SERVER, AUTHENTICATOR],
            )
            .inSingletonScope();
        bind(HTTP_CONTROLLER)
            .toResolvedValue(
                (http: HttpServer, flow: SignInFlow) => new SignOutHttpController(http, flow, signOutDoc),
                [HTTP_SERVER, SIGN_IN_FLOW],
            )
            .inSingletonScope();
    }
}
