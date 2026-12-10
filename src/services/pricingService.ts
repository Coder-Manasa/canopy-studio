
import type {
  PanelConfigurations,
  ProductOptions,
} from "../types/configuration";

export type TentSize = "5 × 5 ft" | "6.5 × 6.5 ft" | "8 × 8 ft";

export type PricingRequest = {
  size: TentSize;
  panelConfigurations: PanelConfigurations;
  productOptions?: ProductOptions;
};

export type PricingQuote = {
  currency: "INR";
  basePrice: number;
  customizedPanelCount: number;
  customizationCost: number;
  optionsCost: number;
  totalPrice: number;
  breakdown: {
    description: string;
    amount: number;
  }[];
};

// Demonstration catalogue prices.
const BASE_PRICES: Record<TentSize, number> = {
  "5 × 5 ft": 18000,
  "6.5 × 6.5 ft": 23000,
  "8 × 8 ft": 28000,
};

const CUSTOMIZED_PANEL_PRICE = 750;

// Mock option adjustments. Replace with API prices when available.
const FRAME_PRICES = {
  "with-frame": 0,
  "canopy-only": -10000,
  "light-up-frame": 8000,
} as const;

const SIDE_WALL_PRICES = {
  none: 0,
  "one-single": 4000,
  "three-single": 10000,
  "one-double": 6000,
  "three-double": 15000,
} as const;

const HALF_WALL_PRICES = {
  none: 0,
  "two-single": 5000,
  "two-double": 7000,
} as const;

const DEFAULT_OPTIONS: ProductOptions = {
  frame: "with-frame",
  sideWalls: "none",
  wallPrinting: "single-sided",
  halfWalls: "none",
};

export async function getPricingQuote(
  request: PricingRequest
): Promise<PricingQuote> {
  await new Promise((resolve) => setTimeout(resolve, 200));

  const options = request.productOptions ?? DEFAULT_OPTIONS;

  const basePrice = BASE_PRICES[request.size];

  const customizedPanelCount = Object.values(
    request.panelConfigurations
  ).filter((panel) => Boolean(panel.artworkImage)).length;

  const customizationCost =
    customizedPanelCount * CUSTOMIZED_PANEL_PRICE;

  const frameCost = FRAME_PRICES[options.frame];
  const sideWallCost = SIDE_WALL_PRICES[options.sideWalls];
  const halfWallCost = HALF_WALL_PRICES[options.halfWalls];

  const optionsCost = frameCost + sideWallCost + halfWallCost;

  const breakdown = [
    {
      description: `${request.size} canopy tent`,
      amount: basePrice,
    },
    {
      description: "Frame option",
      amount: frameCost,
    },
    {
      description: "Side wall option",
      amount: sideWallCost,
    },
    {
      description: "Half wall option",
      amount: halfWallCost,
    },
    {
      description: `Artwork / text customization (${customizedPanelCount} panels)`,
      amount: customizationCost,
    },
  ].filter((item) => item.amount !== 0);

  return {
    currency: "INR",
    basePrice,
    customizedPanelCount,
    customizationCost,
    optionsCost,
    totalPrice: basePrice + optionsCost + customizationCost,
    breakdown,
  };
}
