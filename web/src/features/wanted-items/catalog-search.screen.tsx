import { CatalogSearchView } from "./view/catalog-search.view";
import { useCatalogSearchViewModel } from "./view-model/useCatalogSearchViewModel";

type CatalogSearchScreenProps = { accountId: string };

export function CatalogSearchScreen({ accountId }: CatalogSearchScreenProps) {
    return <CatalogSearchView {...useCatalogSearchViewModel(accountId)} />;
}
