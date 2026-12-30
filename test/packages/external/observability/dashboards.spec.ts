import compose from "@/packages/external/observability/compose.yaml";
import overview from "@/packages/external/observability/grafana/dashboards/overview.json";
import oneDeposit from "@/packages/external/observability/grafana/dashboards/one-deposit-or-trade.json";
import { StartupUrls } from "@/composition-root/startup-urls";
import { BIDDING_LOG_EVENTS } from "@/contexts/trading/bidding/application/bidding.log-events";
import { CSG_LOG_EVENTS } from "@/contexts/trading/shared/infrastructure/csgoempire/csg.log-events";
import { SALE_ALERT } from "@/contexts/delivery/application/sale.log-events";
import { DEPOSIT_ALERT } from "@/contexts/trading/deposit/application/deposit-alert";
import { DEPOSIT_LOG_EVENTS } from "@/contexts/trading/deposit/application/deposit.log-events";
import { DELIVERY_LOG_EVENTS } from "@/contexts/delivery/application/delivery.log-events";
import { STEAM_LOG_EVENTS } from "@/contexts/delivery/infrastructure/steam/steam.log-events";
import {
    TRADE_RECORD_ALERT,
    TRADE_RECORD_LOG_EVENTS,
} from "@/contexts/trade-records/application/trade-record.log-events";

type Transformation = { options: { include?: { names: string[] } } };
type FieldLink = { url: string };
type FieldOverride = { properties: { id: string; value: unknown }[] };
type Panel = {
    fieldConfig?: { overrides: FieldOverride[] };
    description?: string;
    targets?: { expr: string }[];
    transformations?: Transformation[];
};
type ComposeFile = { services: { grafana: { ports: string[] } } };

const HTTP_PORT = 3000;
const WITHOUT_DOCS = false;
const REFUSED_BIDS_QUERY = `{service="bot-cs"} | event=~"bid.rejected|bid.failed"`;
const NEXT_BID_FIELD = "nextBid";
const TRIMMED_INVOICE = `trimAll "# " "\${invoiceId}"`;
const LINKS_PROPERTY = "links";
const DEPOSIT_LINK = "/d/bot-cs-trace?var-depositId=${__value.raw}&";
const LOCALHOST = "127.0.0.1";
const GRAFANA_CONTAINER_PORT = 3000;
const EVENT_FILTER = /\bevent=~?"([^"]+)"/g;
const ALERT_FILTER = /\balert=~"([^"]+)"/;
const EVENT_SEPARATOR = "|";
const LOG_EVENTS = new Set<string>(
    [
        BIDDING_LOG_EVENTS,
        CSG_LOG_EVENTS,
        DEPOSIT_LOG_EVENTS,
        DELIVERY_LOG_EVENTS,
        STEAM_LOG_EVENTS,
        TRADE_RECORD_LOG_EVENTS,
    ].flatMap((catalogue) => Object.values(catalogue)),
);

const eventsIn = (panels: Panel[]): string[] =>
    panels
        .flatMap((panel) => panel.targets ?? [])
        .flatMap(({ expr }) => [...expr.matchAll(EVENT_FILTER)])
        .flatMap(([, events]) => events.split(EVENT_SEPARATOR));

const linksIn = ({ fieldConfig }: Panel): string[] =>
    (fieldConfig?.overrides ?? [])
        .flatMap(({ properties }) => properties)
        .filter(({ id }) => id === LINKS_PROPERTY)
        .flatMap(({ value }) => value as FieldLink[])
        .map(({ url }) => url);

describe("Grafana dashboards", () => {
    it("Should query only events the bot logs", () => {
        const queried = eventsIn([...overview.panels, ...oneDeposit.panels] as Panel[]);

        expect([queried.length > 0, queried.filter((event) => !LOG_EVENTS.has(event))]).toEqual([true, []]);
    });

    it("Should show the next bid of each refused bid", () => {
        const table = (overview.panels as Panel[]).find(({ targets }) =>
            targets?.some(({ expr }) => expr.startsWith(REFUSED_BIDS_QUERY)),
        );
        const names = table?.transformations?.flatMap(({ options }) => options.include?.names ?? []);

        expect(names).toContain(NEXT_BID_FIELD);
        expect(table?.targets?.[0]?.expr).toContain(`${NEXT_BID_FIELD}="${NEXT_BID_FIELD}"`);
    });

    it("Should lead from a CSGOEmpire transaction number, with or without its #, to its deposit", () => {
        const finder = (oneDeposit.panels as Panel[]).find(({ targets }) =>
            targets?.some(({ expr }) => expr.includes(TRIMMED_INVOICE)),
        );

        const links = finder ? linksIn(finder) : [];

        expect(links).toEqual([expect.stringContaining(DEPOSIT_LINK)]);
    });

    it("Should show the facts of each sale", () => {
        expect(eventsIn(overview.panels as Panel[])).toContain(TRADE_RECORD_LOG_EVENTS.FACT_SAVED);
    });

    it("Should show the alerts of deposits, sales and trade records", () => {
        const expressions = (overview.panels as Panel[]).flatMap((panel) => panel.targets ?? []);

        const shown = expressions.flatMap(({ expr }) => ALERT_FILTER.exec(expr)?.[1].split(EVENT_SEPARATOR) ?? []);

        expect(shown.toSorted()).toEqual([DEPOSIT_ALERT, SALE_ALERT, TRADE_RECORD_ALERT].toSorted());
    });

    it("Should be published on localhost only, on the port of the default observability url", () => {
        const { port } = new URL(StartupUrls.of({ HTTP_PORT }, WITHOUT_DOCS).observability);

        const { ports } = (compose as ComposeFile).services.grafana;

        expect(ports).toEqual([`${LOCALHOST}:${port}:${GRAFANA_CONTAINER_PORT}`]);
    });
});
