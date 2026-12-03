import type { ByMykelPatch } from "@/contexts/catalog/infrastructure/http/bymykel/types/bymykel-patch";
import type { GetPatches } from "@/contexts/catalog/infrastructure/http/bymykel/get-patches";

export const patchCrazyBanana = {
    id: "patch-4550",
    name: "Patch | Crazy Banana",
    description:
        "This patch can be applied to any agent you own. Once applied, it can be removed but not recovered.<br><br><i>Agent for scale</i>",
    def_index: "4550",
    rarity: { id: "rarity_mythical", name: "Remarkable", color: "#8847ff" },
    market_hash_name: "Patch | Crazy Banana",
    image: "https://community.akamai.steamstatic.com/economy/image/i0CoZ81Ui0m-9KwlBY1L_18myuGuq1wfhWSaZgMttyVfPaERSR0Wqmu7LAocGJW3z0i4VeWbwMuyMCvGqkZ04IT81VvmTxz_n9ixpXoPuKX3bPY-JKGXWzaVwL8v4OdrS3vnl0QhsWiEzdz4d3zGOw9yFNIuEqy62DQg",
    original: { name: "patch_banana", image_inventory: "econ/patches/case01/patch_banana" },
} satisfies ByMykelPatch;

export const patches = (): GetPatches.Response => [patchCrazyBanana].map((entry) => structuredClone(entry));
