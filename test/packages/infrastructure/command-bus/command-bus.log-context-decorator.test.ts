import { Command } from "@/packages/building-blocks/command";
import { CommandBusInMemory } from "@/packages/infrastructure/command-bus/command-bus.in-memory";
import { CommandBusLogContextDecorator } from "@/packages/infrastructure/command-bus/command-bus.log-context-decorator";
import { LogContextAlsAdapter } from "@/packages/external/logging/log-context.als-adapter";
import type { LogFields } from "@/packages/application/logger";

const ACCOUNT_ID = 303119;
const AUCTION_ID = 9001;
const BID_VALUE = 1250;
const CORRELATION = { accountId: "accountId", auctionId: "depositId" };

class BidCommand extends Command {
    static readonly COMMAND_NAME = "Bid";
    constructor(
        readonly accountId: number,
        readonly auctionId: number,
        readonly bidValue: number,
    ) {
        super();
    }
}

const contextSeenBy = async (command: Command): Promise<LogFields> => {
    const context = new LogContextAlsAdapter();
    const inner = new CommandBusInMemory();
    const seen: LogFields[] = [];
    inner.register({
        subscribedTo: () => BidCommand.COMMAND_NAME,
        handle: async () => void seen.push(context.fields()),
    });
    await new CommandBusLogContextDecorator(inner, context, CORRELATION).dispatch(command);
    return seen[0];
};

describe("CommandBusLogContextDecorator", () => {
    it("Should put the correlated ids of the command in the log context of its handler", async () => {
        const fields = await contextSeenBy(new BidCommand(ACCOUNT_ID, AUCTION_ID, BID_VALUE));

        expect(fields).toMatchObject({ accountId: ACCOUNT_ID, depositId: AUCTION_ID });
    });

    it("Should name the command in the log context", async () => {
        const fields = await contextSeenBy(new BidCommand(ACCOUNT_ID, AUCTION_ID, BID_VALUE));

        expect(fields.command).toBe(BidCommand.COMMAND_NAME);
    });

    it("Should leave out the fields that correlate nothing", async () => {
        const fields = await contextSeenBy(new BidCommand(ACCOUNT_ID, AUCTION_ID, BID_VALUE));

        expect(fields.bidValue).toBeUndefined();
    });

    it("Should register handlers on the decorated bus", () => {
        const inner = new CommandBusInMemory();
        const registerSpy = jest.spyOn(inner, "register");
        const handler = { subscribedTo: () => BidCommand.COMMAND_NAME, handle: async () => {} };

        new CommandBusLogContextDecorator(inner, new LogContextAlsAdapter(), CORRELATION).register(handler);

        expect(registerSpy).toHaveBeenCalledWith(handler);
    });
});
