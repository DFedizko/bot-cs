import { AgentRarity } from "@/contexts/shared-kernel/domain/agent-rarity";

const OFFICIAL_NAMES = ["Distinguished", "Exceptional", "Superior", "Master"];

describe("AgentRarity", () => {
    it("Should name every agent rarity as CS2 displays it, from the lowest to the highest", () => {
        const names: string[] = Object.values(AgentRarity);

        expect(names).toEqual(OFFICIAL_NAMES);
    });
});
