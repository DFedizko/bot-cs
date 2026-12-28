import { afterEach, describe, expect, it, jest, spyOn } from "bun:test";
import { BrowserExternalNavigator } from "@/features/auth";

const GOOGLE_URL = "https://accounts.google.com/o/oauth2/v2/auth?state=example";

const stopLeaving = () => spyOn(window.location, "assign").mockImplementation(() => undefined);

describe("BrowserExternalNavigator", () => {
    afterEach(() => jest.restoreAllMocks());

    it("Should open the other site in the same tab", () => {
        const assign = stopLeaving();

        void new BrowserExternalNavigator().leaveTo(GOOGLE_URL);

        expect(assign).toHaveBeenCalledWith(GOOGLE_URL);
    });

    it("Should finish when the browser brings the page back", async () => {
        stopLeaving();
        const leaving = new BrowserExternalNavigator().leaveTo(GOOGLE_URL);

        window.dispatchEvent(new Event("pageshow"));

        expect(await leaving).toBeUndefined();
    });
});
