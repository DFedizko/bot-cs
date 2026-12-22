import pretty, { type PrettyOptions } from "pino-pretty";

const EVENT_COLUMNS = 26;
const CONTROL_CHARACTERS = /\p{Cc}+/gu;
const SHOWN_APART = ["level", "time", "event", "itemName", "marketHashName", "msg", "err"];
const INTERNAL = [
    "pid",
    "hostname",
    "service",
    "severity",
    "traceId",
    "spanId",
    "parentSpanId",
    "accountId",
    "command",
];
const HIDDEN_FIELDS = new Set([...SHOWN_APART, ...INTERNAL, "requestBody"]);

const toSafeText = (value: unknown): string =>
    (typeof value === "string" ? value : (JSON.stringify(value) ?? "")).replace(CONTROL_CHARACTERS, " ");

const otherFieldsOf = (log: Record<string, unknown>): string => {
    const fields = Object.entries(log).filter(([field]) => !HIDDEN_FIELDS.has(field));
    return fields.length === 0 ? "" : toSafeText(Object.fromEntries(fields));
};

export const terminalLogOptions: PrettyOptions = {
    translateTime: "SYS:HH:MM:ss",
    hideObject: true,
    messageFormat: (log, _key, _label, { colors }) => {
        const event = toSafeText(log.event).padEnd(EVENT_COLUMNS);
        const details = [log.itemName ?? log.marketHashName, log.msg ?? log.err].map(toSafeText).filter(Boolean);
        const others = otherFieldsOf(log);
        if (log.alert) return colors.whiteBright(colors.bgRed([event, ...details, others].join(" ")));
        return [colors.cyan(event), ...details.map((detail) => colors.bold(detail)), colors.gray(others)].join(" ");
    },
};

export default (options: { destination: number }) => pretty({ ...terminalLogOptions, ...options });
