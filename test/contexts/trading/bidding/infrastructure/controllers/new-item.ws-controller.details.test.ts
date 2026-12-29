import { EvaluateItemCommand } from "@/contexts/trading/bidding/application/evaluate-item/evaluate-item.command";
import { NewItemWsController } from "@/contexts/trading/bidding/infrastructure/controllers/new-item.ws-controller";
import { CsgSocketFake } from "@/contexts/trading/shared/external/csgoempire/market/csg-socket.fake";
import type { NewItem } from "@/contexts/trading/shared/infrastructure/csgoempire/ws-events/new-item";
import { newItem } from "./__mocks__/new-item.mock";

const ACCOUNT_ID = 303119;
const RECENT_DELIVERIES = { deliveryRate: 1, deliveryMinutes: 237 };
const IMAGES = "https://community.akamai.steamstatic.com/economy/image/";
const [WITHOUT_DETAILS, WITHOUT_STICKERS, WITH_STICKERS] = newItem as [
    NewItem[number],
    NewItem[number],
    NewItem[number],
];

const commandOf = async (item: NewItem[number]): Promise<EvaluateItemCommand> => {
    const socket = new CsgSocketFake(ACCOUNT_ID, "our-account");
    const dispatch = jest.fn(async () => {});
    new NewItemWsController(socket, { dispatch });
    socket.connect();
    socket.emit("identify");
    socket.emit("filters");
    socket.receive("new_item", [item]);
    const [[command]] = dispatch.mock.calls as unknown as [[EvaluateItemCommand]];
    return command;
};

describe("NewItemWsController: details", () => {
    it("Should tell what is known of the item", async () => {
        const { details } = await commandOf(WITH_STICKERS);

        expect(details).toMatchObject({
            imageUrl: `${IMAGES}${WITH_STICKERS.icon_url}`,
            type: "Sniper Rifle",
            rarity: "Covert",
            wearName: "Well-Worn",
            wearFloat: 0.398,
            fadePercentage: null,
            bluePercentage: null,
        });
    });

    it("Should keep a sticker without wear unknown and serve its image from the same host", async () => {
        const { details } = await commandOf(WITH_STICKERS);

        const [sticker] = details?.stickers ?? [];
        expect(sticker).toMatchObject({ name: "Fnatic | Rio 2022", wear: null });
        expect(sticker?.imageUrl).toStartWith(`${IMAGES}-9a81dl`);
    });

    it("Should tell missing details as unknown", async () => {
        const [missing, none] = await Promise.all([commandOf(WITHOUT_DETAILS), commandOf(WITHOUT_STICKERS)]);

        const unknown = { wearFloat: null, stickers: null, fadePercentage: null, bluePercentage: null };
        expect(missing.details).toMatchObject(unknown);
        expect(none.details?.stickers).toEqual([]);
    });

    it("Should tell the seller's recent deliveries, or that there are none", async () => {
        const [recent, unknown] = await Promise.all([commandOf(WITH_STICKERS), commandOf(WITHOUT_DETAILS)]);

        expect(recent.seller).toEqual(RECENT_DELIVERIES);
        expect(unknown.seller).toEqual({ deliveryRate: null, deliveryMinutes: null });
    });
});
