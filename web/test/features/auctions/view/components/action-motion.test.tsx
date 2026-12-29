import { afterEach, describe, expect, expectTypeOf, it } from "bun:test";
import type { ComponentProps } from "react";
import { render } from "@testing-library/react";
import type { AuctionAction } from "@/features/auctions/model/auction-action";
import { ActionMotion } from "@/features/auctions/view/components/action-motion";
import { addMotionStyles } from "./__builders__/add-motion-styles";

const ACTIONS = [
    "match_found",
    "bid_placed",
    "outbid",
    "counter_bid",
    "bid_refused",
    "won",
    "lost",
    "left_at_maximum",
    "bought_directly",
    "waiting_for_offer",
    "received",
    "delivery_failed",
    "listed",
    "buyer_found",
    "offer_sent",
    "money_held",
    "credited",
    "reversed",
] satisfies Array<AuctionAction>;
const WAITING = "waiting_for_offer";
const NO_ANIMATION = "none";
const ENDLESS = "infinite";

type MotionPreference = "reduce" | "no-preference";
type HappyWindow = { happyDOM: { settings: { device: { prefersReducedMotion: MotionPreference } } } };

const preferMotion = (preference: MotionPreference) => {
    (window as unknown as HappyWindow).happyDOM.settings.device.prefersReducedMotion = preference;
};

const drawingOf = (action: AuctionAction) => render(<ActionMotion action={action} />).container.innerHTML;

const readAnimations = async (action: AuctionAction, still?: boolean) => {
    const { container } = render(<ActionMotion action={action} still={still} />);
    const removeStyles = await addMotionStyles(container);
    const animations = [...container.querySelectorAll("*")]
        .map((element) => getComputedStyle(element).animation)
        .filter((animation) => animation && animation !== NO_ANIMATION);
    removeStyles();
    return animations;
};

describe("ActionMotion", () => {
    afterEach(() => preferMotion("no-preference"));

    it("Should show a drawing of its own for each action", () => {
        const drawings = ACTIONS.map(drawingOf);

        expect(new Set(drawings).size).toBe(ACTIONS.length);
    });

    it("Should accept only the known actions", () => {
        type Action = ComponentProps<typeof ActionMotion>["action"];

        expectTypeOf<Action>().toEqualTypeOf<(typeof ACTIONS)[number]>();
    });

    it("Should be hidden from screen readers", () => {
        const { container } = render(<ActionMotion action="won" />);

        expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
    });

    it.each(ACTIONS)("Should animate %s, endlessly only while waiting", async (action) => {
        const animations = await readAnimations(action);

        expect(animations).not.toEqual([]);
        expect(animations.some((animation) => animation.includes(ENDLESS))).toBe(action === WAITING);
    });

    it.each(ACTIONS)("Should show the still of %s with reduced motion", async (action) => {
        preferMotion("reduce");

        const animations = await readAnimations(action);

        expect(animations).toEqual([]);
    });

    it.each(ACTIONS)("Should show the still of %s when asked", async (action) => {
        const animations = await readAnimations(action, true);

        expect(animations).toEqual([]);
    });
});
