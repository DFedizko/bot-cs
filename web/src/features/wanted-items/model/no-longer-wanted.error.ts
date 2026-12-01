export class NoLongerWantedError extends Error {
    static readonly ERROR_NAME = "NoLongerWantedError";

    constructor(readonly itemName: string) {
        super(`The account no longer wants "${itemName}"`);
        this.name = NoLongerWantedError.ERROR_NAME;
    }
}
