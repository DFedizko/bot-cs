import { UUID } from "@/packages/domain-primitives/uuid";
import { Counter, CounterIncrementedEvent } from "./__mocks__/counter/counter";

const ID = UUID.create();
const NO_EVENTS = 0;
const history = () => [new CounterIncrementedEvent(ID, 2), new CounterIncrementedEvent(ID, 3)];

describe("EventSourcedAggregateRoot", () => {
    describe("rebuilding from its history", () => {
        it("Should rebuild its state by applying every past event", () => {
            expect(Counter.fromHistory(ID, history()).getTotal()).toBe(5);
        });

        it("Should be at the version of its last past event", () => {
            expect(Counter.fromHistory(ID, history()).getVersion()).toBe(history().length);
        });

        it("Should record no new event", () => {
            expect(Counter.fromHistory(ID, history()).pullDomainEvents()).toHaveLength(NO_EVENTS);
        });
    });

    describe("recording a new event", () => {
        it("Should apply the event to its state", () => {
            const counter = Counter.fromHistory(ID, history());

            counter.increment(4);

            expect(counter.getTotal()).toBe(9);
        });

        it("Should keep the version it was loaded at until its new events are pulled", () => {
            const counter = Counter.fromHistory(ID, history());

            counter.increment(4);

            expect(counter.getVersion()).toBe(history().length);
        });

        it("Should move its version past the new events once they are pulled", () => {
            const counter = Counter.fromHistory(ID, history());
            counter.increment(4);

            counter.pullDomainEvents();

            expect(counter.getVersion()).toBe(history().length + 1);
        });

        it("Should hand over the new events in the order they were recorded", () => {
            const counter = Counter.fromHistory(ID, []);
            counter.increment(1);
            counter.increment(2);

            const events = counter.pullDomainEvents();

            expect(events.map((event) => event.payload)).toEqual([{ by: 1 }, { by: 2 }]);
        });
    });
});
