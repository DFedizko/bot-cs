import { describe, expect, it } from "bun:test";
import { toRetryWears } from "@/features/wanted-items/model/to-retry-wears";
import { asiimovIn, asiimovWearsBuilder } from "../__builders__/asiimov-wears.builder";

const WEARS = asiimovWearsBuilder("Factory New", "Field-Tested", "Well-Worn");

describe("toRetryWears", () => {
    it("Should keep only the wears the bot failed to add", () => {
        const added = [
            { name: asiimovIn("Factory New").marketHashName, outcome: "already-wanted" as const },
            { name: asiimovIn("Field-Tested").marketHashName, outcome: "added" as const },
            { name: asiimovIn("Well-Worn").marketHashName, outcome: "failed" as const },
        ];

        expect(toRetryWears(added, WEARS)).toEqual(["Well-Worn"]);
    });

    it("Should keep no wear for an item outside the wears", () => {
        expect(toRetryWears([{ name: "★ Karambit", outcome: "failed" }], WEARS)).toEqual([]);
    });
});
