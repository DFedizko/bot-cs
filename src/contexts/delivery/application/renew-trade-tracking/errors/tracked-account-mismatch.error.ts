import { BaseError } from "@/packages/building-blocks/base-error";

export class TrackedAccountMismatchError extends BaseError {
    constructor(steamId: string, trackedSteamId: string) {
        super({
            message: `the Steam account "${steamId}" is not the one CSGOEmpire tracks ("${trackedSteamId}")`,
            code: "TRACKED_ACCOUNT_MISMATCH",
        });
    }
}
