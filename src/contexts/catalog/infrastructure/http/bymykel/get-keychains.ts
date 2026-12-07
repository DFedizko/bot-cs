import type { ByMykelKeychain } from "./types/bymykel-keychain";

export namespace GetKeychains {
    export type Response = ByMykelKeychain[];
    export type ErrorResponse = string;
}
