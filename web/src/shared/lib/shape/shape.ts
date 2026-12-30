type Check = (value: unknown) => boolean;

export class Shape {
    static readonly number: Check = (value) => Number.isFinite(value);

    static readonly text: Check = (value) => typeof value === "string";

    static readonly flag: Check = (value) => typeof value === "boolean";

    static oneOf(options: ReadonlyArray<unknown>): Check {
        return (value) => options.includes(value);
    }

    static anyOf(...checks: ReadonlyArray<Check>): Check {
        return (value) => checks.some((check) => check(value));
    }

    static nullable(check: Check): Check {
        return (value) => value === null || check(value);
    }

    static listOf(check: Check): Check {
        return (value) => Array.isArray(value) && value.every(check);
    }

    static object(fields: Readonly<Record<string, Check>>): Check {
        return (value) => Shape.isObject(value) && Object.entries(fields).every(([name, check]) => check(value[name]));
    }

    static isObject(value: unknown): value is Record<string, unknown> {
        return typeof value === "object" && value !== null;
    }
}
