import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { HTTP_SERVER } from "@/packages/external/di/packages.identifiers";
import { HttpStatus } from "@/packages/infrastructure/http/http-status";
import {
    bodyFields,
    exampleBody,
    startDocumentedApi,
    toOpenApiPath,
    type DocumentedRoute,
} from "./__builders__/documented-api.builder";

const DOCS_ENV = "development";
const READ_METHOD = "get";
const BODY_TYPES = ["application/json", "text/event-stream"];

const toKey = ({ method, path }: { method: string; path: string }): string => `${method} ${path}`;
const EMPTY_QUERY_VALUE = "";
const REDIRECT = String(HttpStatus.FOUND);
const SUCCESSES = [String(HttpStatus.OK), REDIRECT];

const redirects = ({ operation }: DocumentedRoute): boolean => REDIRECT in operation.responses;

const invalidFields = (route: DocumentedRoute): Record<string, null | string> => {
    const invalid = route.method === READ_METHOD ? EMPTY_QUERY_VALUE : null;
    return Object.fromEntries(bodyFields(route).names.map((name) => [name, invalid]));
};

const hasBody = ({ operation }: DocumentedRoute): boolean =>
    BODY_TYPES.some((type) => operation.responses["200"]?.content?.[type]?.schema);

let container: Container;

describe("Api documentation", () => {
    beforeEach(() => {
        container = testContainer(DOCS_ENV);
    });

    afterEach(async () => {
        await container.get(HTTP_SERVER).close();
    });

    it("Should serve at least one documented route", async () => {
        const api = await startDocumentedApi(container);

        expect(api.documented.length).toBeGreaterThan(0);
    });

    it("Should document every served route", async () => {
        const api = await startDocumentedApi(container);

        const served = api.served.map(({ method, path }) => toKey({ method, path: toOpenApiPath(path) }));

        expect(api.documented.map(toKey).sort()).toEqual(served.sort());
    });

    it("Should give every documented route its own name", async () => {
        const api = await startDocumentedApi(container);

        const names = api.documented.map(({ operation }) => operation.operationId);

        expect(new Set(names).size).toBe(names.length);
    });

    it("Should accept the documented example of every route", async () => {
        const api = await startDocumentedApi(container);

        const answers = await Promise.all(api.documented.map((route) => api.send(route, exampleBody(route))));

        expect(answers.filter(({ status }) => status === HttpStatus.BAD_REQUEST)).toEqual([]);
    });

    it("Should require exactly the documented required fields of every route", async () => {
        const api = await startDocumentedApi(container);

        const answers = await Promise.all(api.documented.map((route) => api.send(route, {})));

        expect(answers.map(({ fields }) => fields)).toEqual(api.documented.map((route) => bodyFields(route).required));
    });

    it("Should validate exactly the documented body fields of every route", async () => {
        const api = await startDocumentedApi(container);

        const answers = await Promise.all(api.documented.map((route) => api.send(route, invalidFields(route))));

        expect(answers.map(({ fields }) => fields)).toEqual(api.documented.map((route) => bodyFields(route).names));
    });

    it("Should give an example to every path param", async () => {
        const api = await startDocumentedApi(container);

        const params = api.documented.flatMap(({ operation }) => operation.parameters);

        expect(params.filter(({ schema }) => schema.examples === undefined)).toEqual([]);
    });

    it("Should describe every param", async () => {
        const api = await startDocumentedApi(container);

        const params = api.documented.flatMap(({ operation }) => operation.parameters);

        expect(params.filter(({ description }) => description === undefined).map(({ name }) => name)).toEqual([]);
    });

    it("Should document the body every route that reads answers with", async () => {
        const api = await startDocumentedApi(container);

        const reads = api.documented.filter((route) => route.method === READ_METHOD && !redirects(route));

        expect(reads.filter((route) => !hasBody(route))).toEqual([]);
    });

    it("Should document a success and the internal error of every route", async () => {
        const api = await startDocumentedApi(container);

        const statuses = api.documented.map(({ operation }) => Object.keys(operation.responses));

        const isComplete = (codes: string[]) => codes.includes("500") && SUCCESSES.some((code) => codes.includes(code));
        expect(statuses.filter((codes) => !isComplete(codes))).toEqual([]);
    });
});
