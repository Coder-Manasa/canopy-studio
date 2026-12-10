
export type PanelSide =
  | "roof-front"
  | "roof-back"
  | "roof-left"
  | "roof-right"
  | "valance-front"
  | "valance-back"
  | "valance-left"
  | "valance-right";

export type PanelLayer = "outer" | "inner";

export type PanelId = `${PanelLayer}-${PanelSide}`;

export type PanelConfig = {
  color: string;
  artworkImage: string;
  artworkJson: string;
};

export type PanelConfigurations = Record<PanelId, PanelConfig>;

export type ProductOptions = {
  frame: "canopy-only" | "light-up-frame" | "with-frame";
  sideWalls:
    | "none"
    | "one-single"
    | "one-double"
    | "three-single"
    | "three-double";
  wallPrinting: "single-sided" | "double-sided";
  halfWalls: "none" | "two-single" | "two-double";
};

export const DEFAULT_PRODUCT_OPTIONS: ProductOptions = {
  frame: "with-frame",
  sideWalls: "none",
  wallPrinting: "single-sided",
  halfWalls: "none",
};

export const PANEL_IDS: PanelId[] = [
  "outer-roof-front",
  "outer-roof-back",
  "outer-roof-left",
  "outer-roof-right",
  "outer-valance-front",
  "outer-valance-back",
  "outer-valance-left",
  "outer-valance-right",
  "inner-roof-front",
  "inner-roof-back",
  "inner-roof-left",
  "inner-roof-right",
  "inner-valance-front",
  "inner-valance-back",
  "inner-valance-left",
  "inner-valance-right",
];

export const PANEL_LIST: {
  id: PanelId;
  label: string;
  section: PanelLayer;
}[] = [
  { id: "outer-roof-front", label: "Roof Front", section: "outer" },
  { id: "outer-roof-back", label: "Roof Back", section: "outer" },
  { id: "outer-roof-left", label: "Roof Left", section: "outer" },
  { id: "outer-roof-right", label: "Roof Right", section: "outer" },
  { id: "outer-valance-front", label: "Valance Front", section: "outer" },
  { id: "outer-valance-back", label: "Valance Back", section: "outer" },
  { id: "outer-valance-left", label: "Valance Left", section: "outer" },
  { id: "outer-valance-right", label: "Valance Right", section: "outer" },
  { id: "inner-roof-front", label: "Roof Front", section: "inner" },
  { id: "inner-roof-back", label: "Roof Back", section: "inner" },
  { id: "inner-roof-left", label: "Roof Left", section: "inner" },
  { id: "inner-roof-right", label: "Roof Right", section: "inner" },
  { id: "inner-valance-front", label: "Valance Front", section: "inner" },
  { id: "inner-valance-back", label: "Valance Back", section: "inner" },
  { id: "inner-valance-left", label: "Valance Left", section: "inner" },
  { id: "inner-valance-right", label: "Valance Right", section: "inner" },
];

export const createDefaultPanelConfigurations =
  (): PanelConfigurations =>
    Object.fromEntries(
      PANEL_IDS.map((id) => [
        id,
        {
          color: "#ffffff",
          artworkImage: "",
          artworkJson: "",
        },
      ])
    ) as PanelConfigurations;
