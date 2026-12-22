import type { LogFields } from "@/packages/application/logger";

const NAME_FIELDS = ["itemName", "marketHashName"] as const;
const DEPOSIT = "deposit";
const TRADE = "trade";
const SUBJECT_BY_ID_FIELD = { depositId: DEPOSIT, auctionId: DEPOSIT, tradeId: TRADE, purchaseId: TRADE } as const;

export class ItemNameMemory {
    static readonly DEFAULT_CAPACITY = 2_000;
    private readonly names = new Map<string, string>();

    constructor(private readonly capacity = ItemNameMemory.DEFAULT_CAPACITY) {}

    nameOf(fields: LogFields): string | undefined {
        const subjects = this.subjectsOf(fields);
        const name = this.nameIn(fields) ?? this.recall(subjects);
        if (name !== undefined) subjects.forEach((subject) => this.remember(subject, name));
        return name;
    }

    private subjectsOf(fields: LogFields): string[] {
        return Object.entries(SUBJECT_BY_ID_FIELD)
            .filter(([field]) => fields[field] !== undefined && fields[field] !== null)
            .map(([field, subject]) => `${subject}:${String(fields[field])}`);
    }

    private nameIn(fields: LogFields): string | undefined {
        return NAME_FIELDS.map((field) => fields[field]).find(
            (name): name is string => typeof name === "string" && name !== "",
        );
    }

    private recall(subjects: string[]): string | undefined {
        return subjects.map((subject) => this.names.get(subject)).find((name) => name !== undefined);
    }

    private remember(subject: string, name: string): void {
        this.names.delete(subject);
        this.names.set(subject, name);
        const [oldest] = this.names.keys();
        if (this.names.size > this.capacity && oldest !== undefined) this.names.delete(oldest);
    }
}
