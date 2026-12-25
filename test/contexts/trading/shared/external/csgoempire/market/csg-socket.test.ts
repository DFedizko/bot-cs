import { CsgSocketFake } from "./csg-socket.fake";

const EVENT = "auction_update";

let socket: CsgSocketFake;
let received: unknown[];

const identify = () => {
    socket.connect();
    socket.emit("identify");
    socket.emit("filters");
};

describe("CSGOEmpire socket", () => {
    beforeEach(() => {
        received = [];
        socket = new CsgSocketFake(303119, "our-account");
        socket.on(EVENT, (payload) => received.push(payload));
    });

    it("Should greet a guest first and the account after it identifies", () => {
        const greetings: { authenticated: boolean }[] = [];
        socket.on<{ authenticated: boolean }>("init", (init) => greetings.push(init));

        identify();

        expect(greetings.map(({ authenticated }) => authenticated)).toEqual([false, true]);
    });

    it("Should send item events only after the filters", () => {
        socket.connect();
        socket.emit("identify");
        socket.receive(EVENT, 1);
        socket.emit("filters");
        socket.receive(EVENT, 2);

        expect(received).toEqual([2]);
    });

    it("Should lose the events sent while it is disconnected", () => {
        identify();
        socket.disconnect();
        socket.receive(EVENT, 1);
        identify();
        socket.receive(EVENT, 2);

        expect(received).toEqual([2]);
    });

    it("Should repeat, reorder and drop the events a test holds", () => {
        identify();
        socket.holdEvents();
        [1, 2, 3].forEach((payload) => socket.receive(EVENT, payload));
        socket.releaseEvents(([first, , third]) => [third, first, first]);

        expect(received).toEqual([3, 1, 1]);
    });
});
