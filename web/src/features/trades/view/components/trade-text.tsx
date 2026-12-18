import { NoValue } from "./no-value";

type TradeTextProps = { text: string | null };

export function TradeText({ text }: TradeTextProps) {
    return text === null ? <NoValue /> : <>{text}</>;
}
