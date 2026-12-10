
import type {
  PanelConfigurations,
  ProductOptions,
} from "../types/configuration";

import type {
  PricingQuote,
  TentSize,
} from "./pricingService";

export type CartRequest = {
  size: TentSize;
  panelConfigurations: PanelConfigurations;
  productOptions: ProductOptions;
  quote: PricingQuote;
};

export type CartResponse = {
  success: boolean;
  cartId: string;
  itemCount: number;
  totalPrice: number;
  message: string;
};

let mockCart: CartRequest[] = [];

export async function addConfigurationToCart(
  request: CartRequest
): Promise<CartResponse> {
  // Simulate Shopify's cart API.
  await new Promise((resolve) => setTimeout(resolve, 400));

  mockCart.push(
    JSON.parse(JSON.stringify(request)) as CartRequest
  );

  return {
    success: true,
    cartId: `CANOPY-${Date.now()}`,
    itemCount: mockCart.length,
    totalPrice: mockCart.reduce(
      (total, item) => total + item.quote.totalPrice,
      0
    ),
    message: "Configuration successfully added to mock cart.",
  };
}