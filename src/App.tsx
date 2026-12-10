
import { lazy, Suspense, useEffect, useState } from "react";
import {
  Box,
  Palette,
  Image,
  Type,
  ShoppingCart,
  ChevronRight,
  Menu,
  Download,
  Settings2,
} from "lucide-react";
import { jsPDF } from "jspdf";

const ArtworkEditor = lazy(
  () => import("./components/editor/ArtworkEditor")
);

const TentPreview = lazy(
  () => import("./components/preview/TentPreview")
);

import PanelSelector from "./components/configurator/PanelSelector";

import {
  createDefaultPanelConfigurations,
  DEFAULT_PRODUCT_OPTIONS,
  type PanelId,
  type ProductOptions,
} from "./types/configuration";

import {
  getPricingQuote,
  type PricingQuote,
  type TentSize,
} from "./services/pricingService";

import { addConfigurationToCart } from "./services/cartService";

import "./App.css";

function formatPrice(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

// PDF-safe currency formatting.
function formatPDFPrice(amount: number) {
  return `INR ${amount.toLocaleString("en-IN")}`;
}

function App() {
  const [activeTab, setActiveTab] = useState("Product");

  const [selectedSize, setSelectedSize] =
    useState<TentSize>("8 × 8 ft");

  const [productOptions, setProductOptions] =
    useState<ProductOptions>(DEFAULT_PRODUCT_OPTIONS);

  const [selectedPanel, setSelectedPanel] =
    useState<PanelId>("outer-roof-front");

  const [panelConfigurations, setPanelConfigurations] =
    useState(createDefaultPanelConfigurations);

  const [pricingQuote, setPricingQuote] =
    useState<PricingQuote | null>(null);

  const [pricingLoading, setPricingLoading] = useState(true);
  const [cartLoading, setCartLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [cartMessage, setCartMessage] = useState("");
  const [pdfMessage, setPdfMessage] = useState("");

  const selectedConfig = panelConfigurations[selectedPanel];

  const updateSelectedPanel = (
    updates: Partial<typeof selectedConfig>
  ) => {
    setPanelConfigurations((previous) => ({
      ...previous,
      [selectedPanel]: {
        ...previous[selectedPanel],
        ...updates,
      },
    }));
  };

  const updateProductOption = <
    K extends keyof ProductOptions
  >(
    key: K,
    value: ProductOptions[K]
  ) => {
    setProductOptions((previous) => ({
      ...previous,
      [key]: value,
    }));
  };

  const frameLabels: Record<ProductOptions["frame"], string> = {
    "with-frame": "With frame",
    "canopy-only": "Canopy only (no frame)",
    "light-up-frame": "With light-up frame",
  };

  const sideWallLabels: Record<
    ProductOptions["sideWalls"],
    string
  > = {
    none: "No side walls",
    "one-single": "1 wall - single-sided",
    "three-single": "3 walls - single-sided",
    "one-double": "1 wall - double-sided",
    "three-double": "3 walls - double-sided",
  };

  const halfWallLabels: Record<
    ProductOptions["halfWalls"],
    string
  > = {
    none: "No half walls",
    "two-single": "2 half walls - single-sided",
    "two-double": "2 half walls - double-sided",
  };

  // Calculate the latest configuration price.
  useEffect(() => {
    let cancelled = false;

    const timer = window.setTimeout(async () => {
      setPricingLoading(true);

      try {
        const quote = await getPricingQuote({
          size: selectedSize,
          panelConfigurations,
          productOptions,
        });

        if (!cancelled) {
          setPricingQuote(quote);
        }
      } catch (error) {
        console.error("Pricing request failed:", error);

        if (!cancelled) {
          setPricingQuote(null);
        }
      } finally {
        if (!cancelled) {
          setPricingLoading(false);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [selectedSize, panelConfigurations, productOptions]);

  // Add the complete configuration to the mock cart.
  const handleAddToCart = async () => {
    if (!pricingQuote || pricingLoading || cartLoading) return;

    setCartLoading(true);
    setCartMessage("");

    try {
      const result = await addConfigurationToCart({
        size: selectedSize,
        panelConfigurations,
        productOptions,
        quote: pricingQuote,
      });

      setCartMessage(
        `Added successfully! Cart ID: ${result.cartId}`
      );

      console.log("Mock cart response:", result);
    } catch (error) {
      console.error("Add to cart failed:", error);

      setCartMessage(
        "Could not add the configuration. Please try again."
      );
    } finally {
      setCartLoading(false);
    }
  };

  // Generate a PDF with product options, panel designs and pricing.
  const handleDownloadPDF = async () => {
    if (!pricingQuote || pricingLoading || pdfLoading) return;

    setPdfLoading(true);
    setPdfMessage("");

    try {
      const pdf = new jsPDF("p", "mm", "a4");

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 15;
      const contentWidth = pageWidth - margin * 2;

      // PDF heading.
      pdf.setFillColor(35, 38, 42);
      pdf.rect(0, 0, pageWidth, 32, "F");

      pdf.setTextColor(255, 255, 255);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(19);
      pdf.text("CANOPY STUDIO", margin, 15);

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.text("PRODUCT CONFIGURATION SUMMARY", margin, 23);

      pdf.setTextColor(45, 45, 45);
      pdf.setFontSize(16);
      pdf.setFont("helvetica", "bold");
      pdf.text("Your Custom Canopy", margin, 43);

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.text(`Tent size: ${selectedSize}`, margin, 51);

      pdf.text(
        `Generated: ${new Date().toLocaleDateString("en-IN")}`,
        margin,
        57
      );

      let nextY = 65;

      // Capture the current 3D preview.
      const previewCanvas = document.querySelector(
        ".tent-preview-container canvas"
      ) as HTMLCanvasElement | null;

      if (previewCanvas) {
        try {
          const previewImage = previewCanvas.toDataURL("image/png");

          const imageWidth = contentWidth;
          const imageHeight = Math.min(
            100,
            imageWidth *
              (previewCanvas.height / previewCanvas.width)
          );

          pdf.setDrawColor(225, 225, 225);

          pdf.roundedRect(
            margin,
            nextY,
            imageWidth,
            imageHeight,
            3,
            3
          );

          pdf.addImage(
            previewImage,
            "PNG",
            margin,
            nextY,
            imageWidth,
            imageHeight,
            undefined,
            "FAST"
          );

          nextY += imageHeight + 12;
        } catch (captureError) {
          console.warn(
            "Could not capture the 3D preview:",
            captureError
          );

          pdf.setFontSize(9);

          pdf.text(
            "3D preview could not be captured. See configuration details below.",
            margin,
            nextY
          );

          nextY += 12;
        }
      }

      // Product options section.
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(13);
      pdf.setTextColor(45, 45, 45);
      pdf.text("Product Options", margin, nextY);

      nextY += 9;

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);

      const productOptionRows = [
        ["Frame", frameLabels[productOptions.frame]],
        ["Side walls", sideWallLabels[productOptions.sideWalls]],
        ["Half walls", halfWallLabels[productOptions.halfWalls]],
      ];

      productOptionRows.forEach(([label, value]) => {
        pdf.setTextColor(90, 90, 90);
        pdf.text(`${label}:`, margin + 2, nextY);

        pdf.setTextColor(45, 45, 45);
        pdf.text(value, 55, nextY);

        nextY += 8;
      });

      nextY += 5;

      // Panel configuration section.
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(13);
      pdf.text("Panel Configuration", margin, nextY);

      nextY += 9;

      pdf.setFontSize(9);
      pdf.setFillColor(242, 240, 236);
      pdf.rect(margin, nextY - 5, contentWidth, 9, "F");

      pdf.setTextColor(45, 45, 45);
      pdf.text("Panel", margin + 2, nextY);
      pdf.text("Fabric color", 100, nextY);
      pdf.text("Artwork", 155, nextY);

      nextY += 8;

      pdf.setFont("helvetica", "normal");

      const panelEntries = Object.entries(
        panelConfigurations
      ) as [
        PanelId,
        typeof panelConfigurations[PanelId]
      ][];

      panelEntries.forEach(([panelId, config]) => {
        if (nextY > pageHeight - 22) {
          pdf.addPage();
          nextY = 20;
        }

        const panelName = panelId.replaceAll("-", " ");

        pdf.setTextColor(55, 55, 55);
        pdf.text(panelName, margin + 2, nextY);

        // Fabric color swatch.
        pdf.setFillColor(config.color);
        pdf.rect(100, nextY - 3.5, 7, 5, "F");

        pdf.setDrawColor(190, 190, 190);
        pdf.rect(100, nextY - 3.5, 7, 5);

        pdf.setTextColor(65, 65, 65);
        pdf.text(config.color.toUpperCase(), 110, nextY);

        pdf.text(
          config.artworkImage ? "Customized" : "None",
          155,
          nextY
        );

        nextY += 8;
      });

      // Price summary.
      if (nextY > pageHeight - 65) {
        pdf.addPage();
        nextY = 20;
      }

      nextY += 8;

      pdf.setDrawColor(210, 210, 210);
      pdf.line(margin, nextY, pageWidth - margin, nextY);

      nextY += 10;

      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(13);
      pdf.setTextColor(45, 45, 45);
      pdf.text("Price Breakdown", margin, nextY);

      nextY += 10;

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(10);
      pdf.setTextColor(55, 55, 55);

      pricingQuote.breakdown.forEach((item) => {
        if (nextY > pageHeight - 45) {
          pdf.addPage();
          nextY = 20;
        }

        pdf.text(item.description, margin, nextY);

        pdf.setFont("helvetica", "bold");

        pdf.text(
          formatPDFPrice(item.amount),
          pageWidth - margin - 5,
          nextY,
          { align: "right" }
        );

        pdf.setFont("helvetica", "normal");
        nextY += 9;
      });

      // Customized panel count.
      nextY += 2;

      pdf.setFontSize(9);
      pdf.setTextColor(110, 110, 110);

      pdf.text(
        `Customized panels: ${pricingQuote.customizedPanelCount} / 16`,
        margin,
        nextY
      );

      nextY += 12;

      // Total price background.
      pdf.setFillColor(35, 38, 42);

      pdf.roundedRect(
        margin,
        nextY - 7,
        contentWidth,
        19,
        2,
        2,
        "F"
      );

      pdf.setTextColor(255, 255, 255);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(12);

      pdf.text("TOTAL PRICE", margin + 5, nextY + 5);

      pdf.text(
        formatPDFPrice(pricingQuote.totalPrice),
        pageWidth - margin - 5,
        nextY + 5,
        { align: "right" }
      );

      // Footer.
      pdf.setTextColor(120, 120, 120);
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);

      pdf.text(
        "Generated by Canopy Studio Product Configurator",
        pageWidth / 2,
        pageHeight - 10,
        { align: "center" }
      );

      pdf.save("Canopy-Studio-Configuration.pdf");

      setPdfMessage(
        "Your configuration PDF has been downloaded."
      );
    } catch (error) {
      console.error("PDF generation failed:", error);

      setPdfMessage(
        "Could not generate the PDF. Please try again."
      );
    } finally {
      setPdfLoading(false);
    }
  };

  const tabs = [
    { name: "Product", icon: Settings2 },
    { name: "Size", icon: Box },
    { name: "Fabric", icon: Palette },
    { name: "Artwork", icon: Image },
    { name: "Text", icon: Type },
  ];

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon">C</div>

          <div>
            <h2>CANOPY STUDIO</h2>
            <span>PRODUCT CONFIGURATOR</span>
          </div>
        </div>

        <div className="header-right">
          <span className="saved">
            ✓ Configuration updated
          </span>

          <button
            className="cart-button"
            onClick={handleAddToCart}
            disabled={
              pricingLoading || cartLoading || !pricingQuote
            }
          >
            <ShoppingCart size={17} />
            {cartLoading ? "Adding..." : "Add to cart"}
          </button>
        </div>
      </header>

      <main className="workspace">
        <aside className="sidebar">
          <div className="sidebar-heading">
            <div>
              <span className="eyebrow">
                CUSTOMIZE YOUR PRODUCT
              </span>

              <h1>
                Design your
                <br />
                canopy tent.
              </h1>
            </div>

            <Menu size={20} />
          </div>

          <div className="steps">
            {tabs.map(({ name, icon: Icon }) => (
              <button
                key={name}
                className={`step ${
                  activeTab === name ? "active" : ""
                }`}
                onClick={() => setActiveTab(name)}
              >
                <span className="step-icon">
                  <Icon size={19} />
                </span>

                <span>{name}</span>

                <ChevronRight size={16} />
              </button>
            ))}
          </div>

          <section className="options">
            <span className="eyebrow">CONFIGURATION</span>

            {activeTab === "Product" && (
              <>
                <h3>Choose your product options</h3>

                <div className="product-option-group">
                  <label>Frame</label>

                  {(
                    [
                      {
                        value: "with-frame",
                        label: "With frame",
                      },
                      {
                        value: "canopy-only",
                        label: "Canopy only (no frame)",
                      },
                      {
                        value: "light-up-frame",
                        label: "With light-up frame",
                      },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.value}
                      className={`option ${
                        productOptions.frame === option.value
                          ? "selected"
                          : ""
                      }`}
                      onClick={() =>
                        updateProductOption("frame", option.value)
                      }
                    >
                      {option.label}

                      <span>
                        {productOptions.frame === option.value
                          ? "✓"
                          : ""}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="product-option-group">
                  <label>Side walls</label>

                  {(
                    [
                      {
                        value: "none",
                        label: "No side walls",
                      },
                      {
                        value: "one-single",
                        label: "1 wall - single-sided print",
                      },
                      {
                        value: "three-single",
                        label: "3 walls - single-sided print",
                      },
                      {
                        value: "one-double",
                        label: "1 wall - double-sided print",
                      },
                      {
                        value: "three-double",
                        label: "3 walls - double-sided print",
                      },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.value}
                      className={`option ${
                        productOptions.sideWalls === option.value
                          ? "selected"
                          : ""
                      }`}
                      onClick={() =>
                        updateProductOption(
                          "sideWalls",
                          option.value
                        )
                      }
                    >
                      {option.label}

                      <span>
                        {productOptions.sideWalls === option.value
                          ? "✓"
                          : ""}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="product-option-group">
                  <label>Half walls</label>

                  {(
                    [
                      {
                        value: "none",
                        label: "No half walls",
                      },
                      {
                        value: "two-single",
                        label: "Set of 2 - single-sided print",
                      },
                      {
                        value: "two-double",
                        label: "Set of 2 - double-sided print",
                      },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.value}
                      className={`option ${
                        productOptions.halfWalls === option.value
                          ? "selected"
                          : ""
                      }`}
                      onClick={() =>
                        updateProductOption(
                          "halfWalls",
                          option.value
                        )
                      }
                    >
                      {option.label}

                      <span>
                        {productOptions.halfWalls === option.value
                          ? "✓"
                          : ""}
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {activeTab === "Size" && (
              <>
                <h3>Select tent size</h3>

                {(
                  [
                    "5 × 5 ft",
                    "6.5 × 6.5 ft",
                    "8 × 8 ft",
                  ] as TentSize[]
                ).map((size) => (
                  <button
                    key={size}
                    className={`option ${
                      selectedSize === size ? "selected" : ""
                    }`}
                    onClick={() => setSelectedSize(size)}
                  >
                    {size}

                    <span>
                      {selectedSize === size ? "✓" : ""}
                    </span>
                  </button>
                ))}
              </>
            )}

            {activeTab === "Fabric" && (
              <>
                <h3>Choose a panel and fabric color</h3>

                <PanelSelector
                  selectedPanel={selectedPanel}
                  onSelect={setSelectedPanel}
                  selectedColor={selectedConfig.color}
                  onColorChange={(color) =>
                    updateSelectedPanel({ color })
                  }
                />

                <p className="hint">
                  {selectedPanel.replaceAll("-", " ")}:{" "}
                  {selectedConfig.color}
                </p>
              </>
            )}

            {activeTab === "Artwork" && (
              <>
                <h3>Choose a panel</h3>

                <PanelSelector
                  selectedPanel={selectedPanel}
                  onSelect={setSelectedPanel}
                  selectedColor={selectedConfig.color}
                  onColorChange={(color) =>
                    updateSelectedPanel({ color })
                  }
                />

                <h3>Upload your artwork</h3>

                <Suspense
                  fallback={
                    <div className="model-placeholder">
                      Loading artwork editor...
                    </div>
                  }
                >
                  <ArtworkEditor
                    key={selectedPanel}
                    panelId={selectedPanel}
                    mode="artwork"
                    value={{
                      image: selectedConfig.artworkImage,
                      json: selectedConfig.artworkJson,
                    }}
                    onArtworkChange={(artwork) =>
                      updateSelectedPanel({
                        artworkImage: artwork.image,
                        artworkJson: artwork.json,
                      })
                    }
                  />
                </Suspense>
              </>
            )}

            {activeTab === "Text" && (
              <>
                <h3>Choose a panel</h3>

                <PanelSelector
                  selectedPanel={selectedPanel}
                  onSelect={setSelectedPanel}
                  selectedColor={selectedConfig.color}
                  onColorChange={(color) =>
                    updateSelectedPanel({ color })
                  }
                />

                <p className="hint">
                  Add text to your selected panel. Move, resize,
                  rotate and edit your text.
                </p>

                <Suspense
                  fallback={
                    <div className="model-placeholder">
                      Loading artwork editor...
                    </div>
                  }
                >
                  <ArtworkEditor
                    key={selectedPanel}
                    panelId={selectedPanel}
                    mode="text"
                    value={{
                      image: selectedConfig.artworkImage,
                      json: selectedConfig.artworkJson,
                    }}
                    onArtworkChange={(artwork) =>
                      updateSelectedPanel({
                        artworkImage: artwork.image,
                        artworkJson: artwork.json,
                      })
                    }
                  />
                </Suspense>
              </>
            )}
          </section>

          <div className="sidebar-bottom">
            <span className="eyebrow">YOUR CONFIGURATION</span>

            <p>{selectedSize} canopy</p>
            <p>Frame: {frameLabels[productOptions.frame]}</p>
            <p>
              Side walls: {sideWallLabels[productOptions.sideWalls]}
            </p>
            <p>
              Half walls: {halfWallLabels[productOptions.halfWalls]}
            </p>
            <p>16 independently configurable fabric sections</p>
          </div>
        </aside>

        <section className="preview">
          <div className="preview-toolbar">
            <div>
              <span className="eyebrow">
                {activeTab === "Artwork" || activeTab === "Text"
                  ? "LIVE DESIGN WORKSPACE"
                  : "LIVE PRODUCT PREVIEW"}
              </span>

              <h2>
                {activeTab === "Artwork" || activeTab === "Text"
                  ? "Design and preview your canopy"
                  : "3D Tent Preview"}
              </h2>
            </div>
          </div>

          {activeTab === "Artwork" || activeTab === "Text" ? (
            <div className="design-workspace">
              <div className="design-editor">
                <h3>2D Panel Editor</h3>

                <Suspense
                  fallback={
                    <div className="model-placeholder">
                      Loading artwork editor...
                    </div>
                  }
                >
                  <ArtworkEditor
                    key={selectedPanel}
                    panelId={selectedPanel}
                    mode={activeTab === "Artwork" ? "artwork" : "text"}
                    value={{
                      image: selectedConfig.artworkImage,
                      json: selectedConfig.artworkJson,
                    }}
                    onArtworkChange={(artwork) =>
                      updateSelectedPanel({
                        artworkImage: artwork.image,
                        artworkJson: artwork.json,
                      })
                    }
                  />
                </Suspense>
              </div>

              <div className="design-preview">
                <h3>3D Live Preview</h3>

                <Suspense
                  fallback={
                    <div className="model-placeholder">
                      Loading 3D preview...
                    </div>
                  }
                >
                  <TentPreview
                    size={selectedSize}
                    panelConfigurations={panelConfigurations}
                  />
                </Suspense>
              </div>
            </div>
          ) : (
            <div className="model-placeholder">
              <Suspense
                fallback={
                  <div className="model-placeholder">
                    Loading 3D preview...
                  </div>
                }
              >
                <TentPreview
                  size={selectedSize}
                  panelConfigurations={panelConfigurations}
                />
              </Suspense>
            </div>
          )}

          <div className="preview-footer">
            <span>
              Selected: {selectedPanel.replaceAll("-", " ")}
            </span>

            <span>Drag to rotate · Scroll to zoom</span>
          </div>
        </section>

        <aside className="summary">
          <span className="eyebrow">ORDER SUMMARY</span>

          <h2>Your design</h2>

          <div className="summary-line">
            <span>Product</span>
            <strong>Logo Canopy Tent</strong>
          </div>

          <div className="summary-line">
            <span>Size</span>
            <strong>{selectedSize}</strong>
          </div>

          <div className="summary-line">
            <span>Frame</span>
            <strong>{frameLabels[productOptions.frame]}</strong>
          </div>

          <div className="summary-line">
            <span>Side walls</span>
            <strong>
              {sideWallLabels[productOptions.sideWalls]}
            </strong>
          </div>

          <div className="summary-line">
            <span>Half walls</span>
            <strong>
              {halfWallLabels[productOptions.halfWalls]}
            </strong>
          </div>

          <div className="summary-line">
            <span>Selected panel</span>
            <strong>
              {selectedPanel.replaceAll("-", " ")}
            </strong>
          </div>

          <div className="summary-line">
            <span>Panel color</span>

            <span
              className="color-dot"
              style={{ background: selectedConfig.color }}
            />
          </div>

          <div className="summary-total">
            <span>PRICE BREAKDOWN</span>

            {pricingLoading && <p>Updating price...</p>}

            {!pricingLoading && pricingQuote && (
              <>
                {pricingQuote.breakdown.map((item) => (
                  <div
                    className="summary-line"
                    key={item.description}
                  >
                    <span>{item.description}</span>
                    <strong>{formatPrice(item.amount)}</strong>
                  </div>
                ))}

                <div className="summary-line">
                  <span>Customized panels</span>
                  <strong>
                    {pricingQuote.customizedPanelCount} / 16
                  </strong>
                </div>

                <h2>{formatPrice(pricingQuote.totalPrice)}</h2>
              </>
            )}

            {!pricingLoading && !pricingQuote && (
              <p>Unable to calculate price. Please try again.</p>
            )}

            <small>
              Demonstration pricing from the mock pricing service.
            </small>
          </div>

          <button
            className="continue-button"
            onClick={handleAddToCart}
            disabled={
              pricingLoading || cartLoading || !pricingQuote
            }
          >
            {cartLoading ? "Adding to cart..." : "Add to cart"}
            <ChevronRight size={18} />
          </button>

          <button
            type="button"
            onClick={handleDownloadPDF}
            disabled={
              pricingLoading || pdfLoading || !pricingQuote
            }
            style={{
              width: "100%",
              marginTop: 10,
              padding: "13px 16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 9,
              border: "1px solid #b58a55",
              borderRadius: 8,
              background: "#fff",
              color: "#292929",
              fontSize: 13,
              fontWeight: 600,
              cursor: pdfLoading ? "wait" : "pointer",
              opacity: pricingLoading || pdfLoading ? 0.6 : 1,
            }}
          >
            <Download size={17} />
            {pdfLoading ? "Generating PDF..." : "Download PDF Summary"}
          </button>

          {pdfMessage && (
            <p className="secure-note" role="status">
              {pdfMessage}
            </p>
          )}

          {cartMessage && (
            <p className="secure-note" role="status">
              {cartMessage}
            </p>
          )}

          <p className="secure-note">
            Secure configuration · Custom-built for you
          </p>
        </aside>
      </main>
    </div>
  );
}

export default App;