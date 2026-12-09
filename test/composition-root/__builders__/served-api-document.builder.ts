import type { Container } from "inversify";
import { HTTP_CONTROLLER, HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { listenOnAnyPort } from "@/packages/external/http/__builders__/any-port.builder";
import { ApiDocumentHttpController } from "@/packages/infrastructure/http/docs/api-document.http-controller";

export const servedApiDocument = async (container: Container): Promise<string> => {
    await container.getAllAsync(HTTP_CONTROLLER);
    const port = listenOnAnyPort(container.get(HTTP_SERVER));
    const response = await fetch(`http://localhost:${port}${ApiDocumentHttpController.PATH}`);
    return response.text();
};
