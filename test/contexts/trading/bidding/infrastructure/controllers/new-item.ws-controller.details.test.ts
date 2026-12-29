import type { Container } from "inversify";
import { testContainer } from "@/__builders__/test-container.builder";
import { NEW_ITEM_CONTROLLER } from "@/contexts/trading/bidding/external/di/bidding.identifiers";
import { CSG_WS_CLIENT } from "@/contexts/trading/shared/external/di/trading-shared.identifiers";
import type { ItemSticker } from "@/contexts/trading/shared/infrastructure/csgoempire/types/item-sticker";
import { COMMAND_BUS } from "@/packages/external/di/packages.identifiers";
import { EvaluateItemCommand } from "@/contexts/trading/bidding/application/evaluate-item/evaluate-item.command";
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

const FADE_AS_TEXT = "81.85491887340200";
const FADE = 81.854918873402;
const BLUE_AS_TEXT = "12.50000000000000";
const BLUE = 12.5;
const UNKNOWN_SELLER = { deliveryRate: null, deliveryMinutes: null };
const STICKER_WITHOUT_IMAGE = { name: "A sticker", wear: null } as ItemSticker;
const withoutField = (field: keyof NewItem[number]): NewItem[number] =>
    ({ ...WITH_STICKERS, [field]: undefined }) as NewItem[number];
const withPercentages = (fade?: string, blue?: string): NewItem[number] => ({
    ...WITH_STICKERS,
    fade_percentage: fade,
    blue_percentage: blue,
});
const withoutStickerImage = (): NewItem[number] => ({ ...WITH_STICKERS, stickers: [STICKER_WITHOUT_IMAGE] });

let container: Container;

const evaluatedFrom = (...items: NewItem): EvaluateItemCommand[] => {
    const socket = new CsgSocketFake(ACCOUNT_ID, "our-account");
    container.rebind(CSG_WS_CLIENT).toConstantValue(socket);
    const dispatch = jest.spyOn(container.get(COMMAND_BUS), "dispatch").mockResolvedValue();
    container.get(NEW_ITEM_CONTROLLER);
    socket.connect();
    socket.emit("identify");
    socket.emit("filters");
    socket.receive("new_item", items);
    const commands = dispatch.mock.calls.map(([command]) => command);
    return commands.filter((command) => command instanceof EvaluateItemCommand);
};

describe("NewItemWsController: details", () => {
    beforeEach(() => {
        container = testContainer();
    });

    it("Should tell what is known of the item", () => {
        const [command] = evaluatedFrom(WITH_STICKERS);

        expect(command?.details).toMatchObject({
            imageUrl: `${IMAGES}${WITH_STICKERS.icon_url}`,
            type: "Sniper Rifle",
            rarity: "Covert",
            wearName: "Well-Worn",
            wearFloat: 0.398,
            fadePercentage: null,
            bluePercentage: null,
        });
    });

    it("Should keep a sticker without wear unknown and serve its image from the same host", () => {
        const [command] = evaluatedFrom(WITH_STICKERS);

        const [sticker] = command?.details?.stickers ?? [];
        expect(sticker).toMatchObject({ name: "Fnatic | Rio 2022", wear: null });
        expect(sticker?.imageUrl).toStartWith(`${IMAGES}-9a81dl`);
    });

    it("Should tell missing details as unknown", () => {
        const [command] = evaluatedFrom(WITHOUT_DETAILS);

        const unknown = { wearFloat: null, stickers: null, fadePercentage: null, bluePercentage: null };
        expect(command?.details).toMatchObject(unknown);
    });

    it("Should tell an item without stickers apart from unknown stickers", () => {
        const [command] = evaluatedFrom(WITHOUT_STICKERS);

        expect(command?.details?.stickers).toEqual([]);
    });

    describe("When the marketplace sends the percentages as text", () => {
        it("Should tell them as numbers", () => {
            const [command] = evaluatedFrom(withPercentages(FADE_AS_TEXT, BLUE_AS_TEXT));

            expect(command?.details).toMatchObject({ fadePercentage: FADE, bluePercentage: BLUE });
        });

        it("Should keep a real zero", () => {
            const [command] = evaluatedFrom(withPercentages("0", "0.00"));

            expect(command?.details).toMatchObject({ fadePercentage: 0, bluePercentage: 0 });
        });

        it.each([
            ["missing", undefined],
            ["empty", ""],
            ["blank", "  "],
            ["not a number", "unknown"],
            ["only partly a number", "81.85%"],
            ["endless", "Infinity"],
        ])("Should tell a percentage that is %s as unknown", (_name, text) => {
            const [command] = evaluatedFrom(withPercentages(text, text));

            expect(command?.details).toMatchObject({ fadePercentage: null, bluePercentage: null });
        });
    });

    it("Should tell the seller's recent deliveries", () => {
        const [command] = evaluatedFrom(WITH_STICKERS);

        expect(command?.seller).toEqual(RECENT_DELIVERIES);
    });

    it("Should tell a new seller's deliveries as unknown", () => {
        const [command] = evaluatedFrom(WITHOUT_DETAILS);

        expect(command?.seller).toEqual(UNKNOWN_SELLER);
    });

    describe("When the marketplace leaves out what only the page shows", () => {
        it.each([
            ["type and rarity", withoutField("item_search"), { details: { type: null, rarity: null } }],
            ["image", withoutField("icon_url"), { details: { imageUrl: null } }],
            ["seller", withoutField("depositor_stats"), { seller: UNKNOWN_SELLER }],
            ["sticker's image", withoutStickerImage(), { details: { stickers: [{ imageUrl: null }] } }],
        ])("Should still evaluate an item without its %s, and the next one", (_name, incomplete, unknown) => {
            const commands = evaluatedFrom(incomplete, WITHOUT_STICKERS);

            expect(commands).toMatchObject([unknown, { itemId: WITHOUT_STICKERS.id }]);
        });
    });
});
