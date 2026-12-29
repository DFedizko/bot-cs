import { mapLibraryOffer } from "@/contexts/delivery/external/steam/steam-library-mapping";
import { FakeSteamLibraryOffer } from "./steam-libraries.fake-adapter";

const CREATED = new Date("2026-10-23T10:21:31.000Z");

describe("mapLibraryOffer", () => {
    it("Should tell when Steam created the offer", () => {
        expect(mapLibraryOffer(new FakeSteamLibraryOffer({ created: CREATED })).createdAt).toBe(CREATED.getTime());
    });

    it("Should not know the creation of an offer Steam hasn't dated", () => {
        expect(mapLibraryOffer(new FakeSteamLibraryOffer()).createdAt).toBeNull();
    });
});
