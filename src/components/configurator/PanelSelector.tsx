
import { PANEL_LIST, type PanelId, type PanelLayer } from "../../types/configuration";

type PanelSelectorProps = {
  selectedPanel: PanelId;
  onSelect: (panel: PanelId) => void;
  selectedColor: string;
  onColorChange: (color: string) => void;
};

const COLORS = [
  "#FFFFFF", "#F2E6D0", "#D8C3A5", "#B58A55",
  "#C0392B", "#E67E22", "#F1C40F", "#2ECC71",
  "#27AE60", "#16A085", "#3498DB", "#2980B9",
  "#34495E", "#8E44AD", "#9B59B6", "#2C2C2C",
];

export default function PanelSelector({
  selectedPanel,
  onSelect,
  selectedColor,
  onColorChange,
}: PanelSelectorProps) {
  const sections: PanelLayer[] = ["outer", "inner"];

  return (
    <div className="panel-selector">
      {sections.map((section) => (
        <div className="panel-group" key={section}>
          <div className="panel-group-heading">
            <div className="panel-heading-indicator" />
            <h3>
              {section === "outer"
                ? "Outer Fabric"
                : "Inner / Underneath Fabric"}
            </h3>
          </div>

          <div className="panel-options">
            {PANEL_LIST.filter(
              (panel) => panel.section === section
            ).map((panel) => {
              const isSelected = selectedPanel === panel.id;

              return (
                <button
                  type="button"
                  key={panel.id}
                  className={`panel-option ${isSelected ? "selected" : ""}`}
                  onClick={() => onSelect(panel.id)}
                >
                  <span>{panel.label}</span>
                  <span className="panel-option-check">
                    {isSelected ? "✓" : ""}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <div className="fabric-color-picker">
        <div className="color-picker-heading">
          <div>
            <h3>Fabric Colour</h3>
            <p>Choose a colour for the selected panel</p>
          </div>
          <div
            className="current-color-preview"
            style={{ backgroundColor: selectedColor }}
          />
        </div>

        <div className="fabric-color-grid">
          {COLORS.map((color) => (
            <button
              type="button"
              key={color}
              className={`fabric-color-swatch ${
                selectedColor.toLowerCase() === color.toLowerCase()
                  ? "active"
                  : ""
              }`}
              style={{ backgroundColor: color }}
              onClick={() => onColorChange(color)}
              title={color}
              aria-label={`Select ${color}`}
            />
          ))}
        </div>

        <label className="custom-color-label">
          Custom colour
          <input
            type="color"
            value={selectedColor}
            onChange={(event) => onColorChange(event.target.value)}
          />
        </label>
      </div>
    </div>
  );
}
