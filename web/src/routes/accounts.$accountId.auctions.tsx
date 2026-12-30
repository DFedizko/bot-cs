import { createFileRoute } from "@tanstack/react-router";
import { AuctionsPage } from "@/pages/auctions.page";

export const Route = createFileRoute("/accounts/$accountId/auctions")({ component: AuctionsPage });
