import { ValueObject } from "@/packages/building-blocks/value-object";
import { AppId } from "./app-id";
import { AssetId } from "./asset-id";
import { MarketHashName } from "@/contexts/shared-kernel/domain/market-hash-name";

export type ExpectedItemProps = { assetId: string; marketName: string; appId: number };

export type ItemCopy = { appId: number; marketHashName: string; isCommodity: boolean };

type ExpectedItemValue = { assetId: AssetId; marketName: MarketHashName; appId: AppId };

export class ExpectedItem extends ValueObject<ExpectedItemValue> {
    static create(props: ExpectedItemProps): ExpectedItem {
        return new ExpectedItem({
            assetId: new AssetId(props.assetId),
            marketName: new MarketHashName(props.marketName),
            appId: new AppId(props.appId),
        });
    }

    isSameAsset(assetId: string, appId: number): boolean {
        return this.value.assetId.getValue() === assetId && this.value.appId.getValue() === appId;
    }

    isIdenticalCopy(item: ItemCopy): boolean {
        return item.isCommodity && this.isNamed(item.marketHashName, item.appId);
    }

    isSameItemAs(other: ExpectedItem): boolean {
        return this.isNamed(other.value.marketName.getValue(), other.value.appId.getValue());
    }

    toPrimitives(): ExpectedItemProps {
        return {
            assetId: this.value.assetId.getValue(),
            marketName: this.value.marketName.getValue(),
            appId: this.value.appId.getValue(),
        };
    }

    private isNamed(marketHashName: string, appId: number): boolean {
        return this.value.appId.getValue() === appId && this.value.marketName.getValue() === marketHashName;
    }
}
