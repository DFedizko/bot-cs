import {
    SendSaleOfferCommand,
    type SendSaleOfferProps,
} from "@/contexts/delivery/application/send-sale-offer/send-sale-offer.command";
import { saleProps } from "@/contexts/delivery/domain/__builders__/sale.builder";

export const sendSaleOfferCommand = (overrides: Partial<SendSaleOfferProps> = {}): SendSaleOfferCommand =>
    new SendSaleOfferCommand({ ...saleProps(), ...overrides });
