import { once } from "node:events";
import pino from "pino";
import { ReadableLogFormatter } from "./readable-log.formatter";

type ReadableLogTransportOptions = { destination: number | string; colors: boolean };

const READY = "ready";

export default async function readableLogTransport({ destination, colors }: ReadableLogTransportOptions) {
    const formatter = new ReadableLogFormatter({ colors, root: process.cwd() });
    const stream = pino.destination({ dest: destination, sync: false });
    const write = stream.write.bind(stream);
    stream.write = (line: string) => write(`${formatter.format(line.trimEnd())}\n`);
    await once(stream, READY);
    return stream;
}
