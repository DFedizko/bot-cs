import pretty, { type PrettyOptions } from "pino-pretty";

const EVENT_COLUMNS = 26;
const CONTROL_CHARACTERS = /\p{Cc}+/gu;
const HIDDEN_FIELDS =
    "pid,hostname,service,severity,event,itemName,marketHashName,traceId,spanId,parentSpanId,accountId,command,requestBody,err";

const toSafeText = (value: unknown): string =>
    (typeof value === "string" ? value : (JSON.stringify(value) ?? "")).replace(CONTROL_CHARACTERS, " ");

export const terminalLogOptions: PrettyOptions = {
    translateTime: "SYS:HH:MM:ss",
    singleLine: true,
    ignore: HIDDEN_FIELDS,
    messageFormat: ({ event, itemName, marketHashName, msg, err, alert }, _key, _label, { colors }) => {
        const label = toSafeText(event).padEnd(EVENT_COLUMNS);
        const details = [itemName ?? marketHashName, msg ?? err].map(toSafeText).filter(Boolean).join("  ");
        return alert ? colors.bgRed(`${label} ${details}`) : `${colors.cyan(label)} ${colors.bold(details)}`;
    },
};

export default (options: { destination: number }) => pretty({ ...terminalLogOptions, ...options });
