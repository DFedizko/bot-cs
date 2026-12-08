import type { HttpServer } from "@/packages/infrastructure/http/http-server";

const ANY_FREE_PORT = 0;

export const listenOnAnyPort = (server: HttpServer, callback?: () => void): number => {
    server.listen(ANY_FREE_PORT, callback);
    return server.port();
};
