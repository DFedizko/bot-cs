import type { LogFields } from "@/packages/application/logger";

const REFUSED = "refused";
const CAUSED_BY = "caused by";
const PAGE_START = "<";
const STACK_FRAME = /^\s*at /;
const MAX_FRAMES = 6;
const MAX_CAUSES = 5;
const MESSAGE_FIELDS = ["message", "error"] as const;

type Failure = { message?: unknown; stack?: unknown; httpStatus?: unknown; responseBody?: unknown; cause?: unknown };

export class LogFailure {
    private readonly errors: Failure[];

    constructor(
        private readonly fields: LogFields,
        private readonly root: string,
    ) {
        this.errors = this.chainFrom(fields.err);
    }

    message(): string | undefined {
        const status = this.refusedStatus();
        const [error] = this.errors;
        const message = this.textOf(error?.message);
        if (status === undefined) return message;
        return `HTTP ${status}: ${this.providerMessage() ?? message ?? REFUSED}`;
    }

    isRefusedCall(): boolean {
        return this.refusedStatus() !== undefined;
    }

    details(): string[] {
        const [error, ...causes] = this.errors;
        const stack = this.textOf(error?.stack) ?? "";
        const frames = stack.split("\n").filter((line) => STACK_FRAME.test(line));
        const cause = causes.map(({ message }) => this.textOf(message)).findLast((message) => message !== undefined);
        const shown = frames.slice(0, MAX_FRAMES).map((frame) => frame.replace(this.root.concat("/"), ""));
        return [...shown, ...(cause === undefined ? [] : [`${CAUSED_BY} ${cause}`])];
    }

    private chainFrom(error: unknown): Failure[] {
        const failures = Array.from({ length: MAX_CAUSES }).reduce<unknown[]>(
            (chain) => [...chain, (chain.at(-1) as Failure | undefined)?.cause],
            [typeof error === "string" ? { message: error } : error],
        );
        return failures.filter((failure): failure is Failure => typeof failure === "object" && failure !== null);
    }

    private refusedStatus(): number | undefined {
        const answered = this.fields.responseBody === undefined ? undefined : this.fields.status;
        const statuses = [answered, ...this.errors.map(({ httpStatus }) => httpStatus)];
        return statuses.find((status): status is number => typeof status === "number");
    }

    private providerMessage(): string | undefined {
        const bodies = [this.fields.responseBody, ...this.errors.map(({ responseBody }) => responseBody)];
        return bodies.map((body) => this.messageIn(body)).find((message) => message !== undefined);
    }

    private messageIn(body: unknown): string | undefined {
        if (typeof body === "string") return body.trimStart().startsWith(PAGE_START) ? undefined : this.textOf(body);
        if (typeof body !== "object" || body === null) return undefined;
        const fields = body as LogFields;
        return MESSAGE_FIELDS.map((field) => this.textOf(fields[field])).find((message) => message !== undefined);
    }

    private textOf(value: unknown): string | undefined {
        return typeof value === "string" && value !== "" ? value : undefined;
    }
}
