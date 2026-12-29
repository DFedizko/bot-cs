export class CsgRecommendedPrice {
    static centsOf(suggested: unknown): number | null {
        return Number.isSafeInteger(suggested) && Number(suggested) > 0 ? Number(suggested) : null;
    }
}
