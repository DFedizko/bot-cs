import compose from "@/packages/external/observability/compose.yaml";
import overview from "@/packages/external/observability/grafana/dashboards/overview.json";
import oneDeposit from "@/packages/external/observability/grafana/dashboards/one-deposit-or-trade.json";
import { StartupUrls } from "@/composition-root/startup-urls";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import { CSG_LOG_EVENTS } from "@/contexts/trading/shared/infrastructure/csgoempire/csg.log-events";
import { DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import { STEAM_LOG_EVENTS } from "@/contexts/delivery/infrastructure/steam/steam.log-events";
import { TRADE_RECORD_LOG_EVENTS } from "@/contexts/trade-records/application/trade-record.log-events";

type Transformation = { options: { include?: { names: string[] } } };
type Panel = { description?: string; targets?: { expr: string }[]; transformations?: Transformation[] };
type ComposeFile = { services: { grafana: { ports: string[] } } };

const HTTP_PORT = 3000;
const WITHOUT_DOCS = false;
const REFUSED_BIDS_QUERY = `{service="bot-cs"} | event=~"bid.rejected|bid.failed"`;
const REFUSAL_FIELDS = ["nextBid", "decision", "stopReason"];
const LOCALHOST = "127.0.0.1";
const GRAFANA_CONTAINER_PORT = 3000;
const EVENT_FILTER = /\bevent=~?"([^"]+)"/g;
const EVENT_SEPARATOR = "|";
const LOG_EVENTS = new Set<string>(
    [BIDDING_LOG_EVENTS, CSG_LOG_EVENTS, DELIVERY_LOG_EVENTS, STEAM_LOG_EVENTS, TRADE_RECORD_LOG_EVENTS].flatMap(
        (catalogue) => Object.values(catalogue),
    ),
);

const eventsIn = (panels: Panel[]): string[] =>
    panels
        .flatMap((panel) => panel.targets ?? [])
        .flatMap(({ expr }) => [...expr.matchAll(EVENT_FILTER)])
        .flatMap(([, events]) => events.split(EVENT_SEPARATOR));

describe("Grafana dashboards", () => {
    it("Should query only events the bot logs", () => {
        const queried = eventsIn([...overview.panels, ...oneDeposit.panels] as Panel[]);

        expect([queried.length > 0, queried.filter((event) => !LOG_EVENTS.has(event))]).toEqual([true, []]);
    });

    it("Should show the next bid and the decision of each refused bid", () => {
        const table = (overview.panels as Panel[]).find(({ targets }) =>
            targets?.some(({ expr }) => expr.startsWith(REFUSED_BIDS_QUERY)),
        );
        const names = table?.transformations?.flatMap(({ options }) => options.include?.names ?? []);

        expect(names).toEqual(expect.arrayContaining(REFUSAL_FIELDS));
        expect(REFUSAL_FIELDS.filter((field) => !table?.targets?.[0]?.expr.includes(`${field}="${field}"`))).toEqual(
            [],
        );
    });

    it("Should be published on localhost only, on the port of the default observability url", () => {
        const { port } = new URL(StartupUrls.of({ HTTP_PORT }, WITHOUT_DOCS).observability);

        const { ports } = (compose as ComposeFile).services.grafana;

        expect(ports).toEqual([`${LOCALHOST}:${port}:${GRAFANA_CONTAINER_PORT}`]);
    });
});
