
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { Canvas, FabricImage, IText } from "fabric";
import {
  ImagePlus,
  Type,
  Trash2,
  RotateCw,
  Copy,
  Upload,
} from "lucide-react";

type ArtworkValue = {
  image: string;
  json: string;
  artworkJson?: string;
};

type ArtworkEditorProps = {
  panelId: string;
  value: ArtworkValue;
  mode?: "artwork" | "text" | "both";
  onArtworkChange: (value: ArtworkValue) => void;
};

type SelectedObject = {
  left: number;
  top: number;
  scaleX: number;
  scaleY: number;
  angle: number;
  fontSize: number;
  fill: string;
  isText: boolean;
};

const DEFAULT_SELECTION: SelectedObject = {
  left: 0,
  top: 0,
  scaleX: 1,
  scaleY: 1,
  angle: 0,
  fontSize: 32,
  fill: "#222222",
  isText: false,
};

// Convert Fabric/CSS colours to a valid #RRGGBB value
// for the browser's native colour input.
function toHexColor(value: unknown): string {
  if (typeof value !== "string") {
    return "#222222";
  }

  const color = value.trim();

  if (/^#[0-9a-f]{6}$/i.test(color)) {
    return color.toLowerCase();
  }

  if (/^#[0-9a-f]{3}$/i.test(color)) {
    return (
      "#" +
      color
        .slice(1)
        .split("")
        .map((character) => character + character)
        .join("")
    ).toLowerCase();
  }

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) return "#222222";

  context.fillStyle = "#222222";
  context.fillStyle = color;

  const normalized = context.fillStyle;

  if (/^#[0-9a-f]{6}$/i.test(normalized)) {
    return normalized.toLowerCase();
  }

  const rgb = normalized.match(
    /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/
  );

  if (rgb) {
    return (
      "#" +
      rgb
        .slice(1, 4)
        .map((part) =>
          Math.min(255, Number(part))
            .toString(16)
            .padStart(2, "0")
        )
        .join("")
    );
  }

  return "#222222";
}

export default function ArtworkEditor({
  panelId,
  value,
  mode = "both",
  onArtworkChange,
}: ArtworkEditorProps) {
  const canvasElement = useRef<HTMLCanvasElement>(null);
  const editorRef = useRef<Canvas | null>(null);
  const callbackRef = useRef(onArtworkChange);
  const valueRef = useRef(value);
  const hydratingRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [selected, setSelected] =
    useState<SelectedObject>(DEFAULT_SELECTION);

  useEffect(() => {
    callbackRef.current = onArtworkChange;
  }, [onArtworkChange]);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const syncSelection = () => {
    const editor = editorRef.current;
    const active = editor?.getActiveObject();

    if (!active) {
      setSelected(DEFAULT_SELECTION);
      return;
    }

    const textObject = active instanceof IText;

    setSelected({
      left: Math.round(active.left ?? 0),
      top: Math.round(active.top ?? 0),
      scaleX: Number((active.scaleX ?? 1).toFixed(2)),
      scaleY: Number((active.scaleY ?? 1).toFixed(2)),
      angle: Math.round(active.angle ?? 0),
      fontSize: textObject ? active.fontSize : 32,
      fill: textObject
        ? toHexColor(active.fill)
        : "#222222",
      isText: textObject,
    });
  };

  const publishArtwork = () => {
    const editor = editorRef.current;

    if (!editor || hydratingRef.current) return;

    try {
      const image = editor.toDataURL({
        format: "png",
        multiplier: 1,
      });

      const json = JSON.stringify(editor.toJSON());

      callbackRef.current({
        image,
        json,
      });
    } catch (error) {
      console.error("Could not save artwork:", error);
    }
  };

  // Create the Fabric canvas.
  useEffect(() => {
    if (!canvasElement.current) return;

    const editor = new Canvas(canvasElement.current, {
      width: 600,
      height: 400,
      backgroundColor: "",
      preserveObjectStacking: true,
      selection: true,
    });

    editorRef.current = editor;
    setReady(true);

    editor.on("object:added", publishArtwork);
    editor.on("object:modified", publishArtwork);
    editor.on("object:removed", publishArtwork);
    editor.on("text:changed", publishArtwork);

    editor.on("object:moving", publishArtwork);
    editor.on("object:scaling", publishArtwork);
    editor.on("object:rotating", publishArtwork);

    editor.on("selection:created", syncSelection);
    editor.on("selection:updated", syncSelection);
    editor.on("selection:cleared", syncSelection);

    return () => {
      editorRef.current = null;
      void editor.dispose();
    };
  }, []);

  // Restore the saved design whenever the selected panel changes.
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || !ready) return;

    let cancelled = false;

    const restoreDesign = async () => {
      hydratingRef.current = true;

      editor.discardActiveObject();
      editor.clear();

      try {
        const savedJson = valueRef.current.json;

        if (savedJson) {
          await editor.loadFromJSON(JSON.parse(savedJson));
        }
      } catch (error) {
        console.error("Could not restore panel artwork:", error);
      }

      if (cancelled) return;

      editor.renderAll();
      hydratingRef.current = false;
      syncSelection();
    };

    void restoreDesign();

    return () => {
      cancelled = true;
    };
  }, [panelId, ready]);

  const addImage = async (file: File) => {
    const editor = editorRef.current;
    if (!editor) return;

    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert("Please upload an image smaller than 10 MB.");
      return;
    }

    const reader = new FileReader();

    reader.onload = async () => {
      try {
        const image = await FabricImage.fromURL(
          String(reader.result)
        );

        const scale = Math.min(
          250 / (image.width || 1),
          250 / (image.height || 1),
          1
        );

        image.set({
          originX: "center",
          originY: "center",
          left: 300,
          top: 200,
          scaleX: scale,
          scaleY: scale,
          cornerColor: "#b58a55",
          borderColor: "#b58a55",
          transparentCorners: false,
        });

        editor.add(image);
        editor.setActiveObject(image);
        editor.requestRenderAll();

        syncSelection();
        publishArtwork();
      } catch (error) {
        console.error("Image upload failed:", error);
        alert("Could not load this image.");
      }
    };

    reader.readAsDataURL(file);
  };

  const handleFileInput = (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    if (file) void addImage(file);

    event.target.value = "";
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);

    const file = event.dataTransfer.files?.[0];

    if (file) void addImage(file);
  };

  const addText = () => {
    const editor = editorRef.current;
    if (!editor) return;

    const text = new IText("YOUR BRAND", {
      originX: "center",
      originY: "center",
      left: 300,
      top: 200,
      fontFamily: "Arial",
      fontSize: 64,
      fill: "#ff0000",
      fontWeight: "bold",
      editable: true,
      cornerColor: "#b58a55",
      borderColor: "#b58a55",
      transparentCorners: false,
    });

    editor.add(text);
    editor.setActiveObject(text);
    editor.requestRenderAll();

    syncSelection();
    publishArtwork();
  };

  const deleteSelected = () => {
    const editor = editorRef.current;
    const active = editor?.getActiveObject();

    if (!editor || !active) return;

    editor.remove(active);
    editor.discardActiveObject();
    editor.requestRenderAll();

    syncSelection();
    publishArtwork();
  };

  const duplicateSelected = () => {
    const editor = editorRef.current;
    const active = editor?.getActiveObject();

    if (!editor || !active) return;

    void active.clone().then((copy) => {
      copy.set({
        left: (active.left ?? 0) + 25,
        top: (active.top ?? 0) + 25,
      });

      editor.add(copy);
      editor.setActiveObject(copy);
      editor.requestRenderAll();

      syncSelection();
      publishArtwork();
    });
  };

  const updateObject = (
    property:
      | "left"
      | "top"
      | "scaleX"
      | "scaleY"
      | "angle"
      | "fontSize"
      | "fill",
    nextValue: number | string
  ) => {
    const editor = editorRef.current;
    const active = editor?.getActiveObject();

    if (!editor || !active) return;

    const safeValue =
      property === "fill"
        ? toHexColor(nextValue)
        : nextValue;

    active.set(property, safeValue);

    // Recalculate text dimensions after font size changes.
    if (
      property === "fontSize" &&
      active instanceof IText
    ) {
      active.initDimensions();
    }

    active.setCoords();

    editor.requestRenderAll();
    syncSelection();
    publishArtwork();
  };

  const rotateSelected = () => {
    updateObject("angle", (selected.angle + 15) % 360);
  };

  return (
    <div className="artwork-editor">
      <div className="artwork-toolbar">
        {mode !== "text" && (
          <label className="artwork-tool">
            <ImagePlus size={16} />
            Upload image

            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              hidden
              onChange={handleFileInput}
            />
          </label>
        )}

        {mode !== "artwork" && (
          <button
            type="button"
            className="artwork-tool"
            onClick={addText}
            disabled={!ready}
          >
            <Type size={16} />
            Add text
          </button>
        )}

        <button
          type="button"
          className="artwork-tool"
          onClick={duplicateSelected}
          disabled={!ready}
        >
          <Copy size={15} />
          Duplicate
        </button>

        <button
          type="button"
          className="artwork-tool"
          onClick={rotateSelected}
          disabled={
            !ready ||
            (!selected.isText &&
              selected.left === 0 &&
              selected.top === 0)
          }
        >
          <RotateCw size={15} />
          Rotate 15°
        </button>

        <button
          type="button"
          className="artwork-tool delete-tool"
          onClick={deleteSelected}
          disabled={!ready}
        >
          <Trash2 size={15} />
          Delete
        </button>
      </div>

      {mode !== "text" && (
        <label className="artwork-drop-zone">
          <Upload size={19} />
          <span>Drop your artwork here or browse files</span>
          <small>PNG, JPG, WEBP or SVG · Maximum 10 MB</small>

          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            hidden
            onChange={handleFileInput}
          />
        </label>
      )}

      <div
        className={`artwork-canvas-wrapper ${
          dragging ? "drag-active" : ""
        }`}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        {dragging && (
          <div className="artwork-drag-overlay">
            Drop artwork to upload
          </div>
        )}

        <canvas ref={canvasElement} />
      </div>

      <div className="artwork-properties">
        <div className="artwork-properties-heading">
          <h4>Selected element properties</h4>

          <span>
            {selected.isText ? "Text" : "Image / Object"}
          </span>
        </div>

        <div className="artwork-property-grid">
          <label>
            Position X

            <input
              type="number"
              value={selected.left}
              onChange={(event) =>
                updateObject("left", Number(event.target.value))
              }
            />
          </label>

          <label>
            Position Y

            <input
              type="number"
              value={selected.top}
              onChange={(event) =>
                updateObject("top", Number(event.target.value))
              }
            />
          </label>

          <label>
            Scale X

            <input
              type="number"
              min="0.1"
              step="0.1"
              value={selected.scaleX}
              onChange={(event) =>
                updateObject("scaleX", Number(event.target.value))
              }
            />
          </label>

          <label>
            Scale Y

            <input
              type="number"
              min="0.1"
              step="0.1"
              value={selected.scaleY}
              onChange={(event) =>
                updateObject("scaleY", Number(event.target.value))
              }
            />
          </label>

          <label>
            Rotation

            <input
              type="number"
              value={selected.angle}
              onChange={(event) =>
                updateObject("angle", Number(event.target.value))
              }
            />
          </label>

          {selected.isText && (
            <>
              <label>
                Font size

                <input
                  type="number"
                  min="8"
                  max="160"
                  value={selected.fontSize}
                  onChange={(event) =>
                    updateObject(
                      "fontSize",
                      Number(event.target.value)
                    )
                  }
                />
              </label>

              <label>
                Text colour

                <input
                  type="color"
                  value={toHexColor(selected.fill)}
                  onChange={(event) =>
                    updateObject("fill", event.target.value)
                  }
                />
              </label>
            </>
          )}
        </div>
      </div>

      <p className="artwork-hint">
        Select an object to move or resize it. Double-click text to edit.
        Each panel keeps its own saved design.
      </p>
    </div>
  );
}
