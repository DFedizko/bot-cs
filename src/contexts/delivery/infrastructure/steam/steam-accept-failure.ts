type SteamFailureDetails = { cause?: unknown; code?: unknown; eresult?: unknown };

export class SteamAcceptFailure {
    private static readonly SELLER_BAN_CAUSE = "TradeBan";
    private static readonly ITEM_SERVER_CAUSE = "ItemServerUnavailable";
    private static readonly HIDDEN = "[hidden]";
    private static readonly UNSAFE_WORDS = /\S*=\S*|\S*:\/\/\S*|\S{24,}/g;
    private static readonly TEMPORARY_TEXTS = [
        /429|rate ?limit|too many requests/i,
        /not logged in|notloggedon|session expired|refused the login/i,
        /timed? ?out|econn|enotfound|eai_again|epipe|enetunreach|ehostunreach/i,
        /socket hang up|no ?connection|connection (closed|lost)/i,
        /http error 5\d\d|malformed json|cannot load new trade data/i,
    ];
    private static readonly TEMPORARY_RESULTS: Readonly<Record<string, number>> = {
        NO_CONNECTION: 3,
        BUSY: 10,
        TIMEOUT: 16,
        SERVICE_UNAVAILABLE: 20,
        NOT_LOGGED_ON: 21,
        EXPIRED: 27,
        CONNECT_FAILED: 35,
        REMOTE_DISCONNECT: 38,
        TRY_ANOTHER_SERVER: 48,
        RATE_LIMIT_EXCEEDED: 84,
    };
    private readonly message: string;
    private readonly details: SteamFailureDetails;

    constructor(error: unknown) {
        this.message = error instanceof Error ? error.message : String(error);
        this.details = error instanceof Error ? error : {};
    }

    isSellerBan(): boolean {
        return this.details.cause === SteamAcceptFailure.SELLER_BAN_CAUSE;
    }

    isTemporary(): boolean {
        const { cause, code, eresult } = this.details;
        const text = `${this.message} ${String(code ?? "")}`;
        return (
            cause === SteamAcceptFailure.ITEM_SERVER_CAUSE ||
            Object.values(SteamAcceptFailure.TEMPORARY_RESULTS).some((result) => result === eresult) ||
            SteamAcceptFailure.TEMPORARY_TEXTS.some((temporary) => temporary.test(text))
        );
    }

    describe(): string {
        return this.message.replace(SteamAcceptFailure.UNSAFE_WORDS, SteamAcceptFailure.HIDDEN);
    }
}
