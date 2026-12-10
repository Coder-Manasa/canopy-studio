
import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import {
  Bounds,
  Center,
  Html,
  OrbitControls,
  useGLTF,
} from "@react-three/drei";
import * as THREE from "three";

import { splitFabricGeometry } from "../../utils/panelGeometry";
import type {
  PanelConfigurations,
  PanelId,
} from "../../types/configuration";

type TentPreviewProps = {
  size: string;
  panelConfigurations: PanelConfigurations;
};

const modelPaths: Record<string, string> = {
  "5 × 5 ft": "/models/Tent_5_5.glb",
  "6.5 × 6.5 ft": "/models/Tent_6_5.glb",
  "8 × 8 ft": "/models/Tent_8_8.glb",
};

type GeometryGroup = {
  start: number;
  count: number;
  materialIndex: number;
};

type PreparedModel = {
  scene: THREE.Group;
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  originalMaps: Map<THREE.Material, THREE.Texture | null>;
};

function getPanelIdFromMaterial(
  material: THREE.Material
): PanelId | null {
  const match = material.name.match(
    /__(outer|inner)-(roof|valance)-(front|back|left|right)$/
  );

  if (!match) return null;

  return `${match[1]}-${match[2]}-${match[3]}` as PanelId;
}

function getImageSize(image: CanvasImageSource | undefined) {
  if (!image) {
    return { width: 1024, height: 1024 };
  }

  const source = image as {
    width?: number;
    height?: number;
    naturalWidth?: number;
    naturalHeight?: number;
  };

  return {
    width: source.naturalWidth || source.width || 1024,
    height: source.naturalHeight || source.height || 1024,
  };
}

function copyTextureSettings(
  texture: THREE.CanvasTexture,
  original: THREE.Texture | null
) {
  texture.colorSpace = THREE.SRGBColorSpace;

  if (!original) {
    texture.flipY = false;
    texture.needsUpdate = true;
    return;
  }

  texture.flipY = original.flipY;
  texture.wrapS = original.wrapS;
  texture.wrapT = original.wrapT;
  texture.magFilter = original.magFilter;
  texture.minFilter = original.minFilter;
  texture.anisotropy = original.anisotropy;
  texture.mapping = original.mapping;
  texture.channel = original.channel;

  texture.offset.copy(original.offset);
  texture.repeat.copy(original.repeat);
  texture.center.copy(original.center);
  texture.rotation = original.rotation;

  texture.matrix.copy(original.matrix);
  texture.matrixAutoUpdate = original.matrixAutoUpdate;

  texture.generateMipmaps = original.generateMipmaps;
  texture.premultiplyAlpha = original.premultiplyAlpha;
  texture.unpackAlignment = original.unpackAlignment;

  // Artwork and fabric colour data must be interpreted as sRGB.
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
}

function createArtworkTexture(
  artworkUrl: string,
  originalMap: THREE.Texture | null,
  geometry: THREE.BufferGeometry,
  group: GeometryGroup,
  panelId: PanelId,
  fabricColor: string,
  onReady: (texture: THREE.CanvasTexture) => void
): () => void {
  const uv = geometry.getAttribute("uv");

  if (!uv) {
    console.warn(`[Artwork] Missing UV attribute: ${panelId}`);
    return () => {};
  }

  const image = new Image();
  let cancelled = false;

  image.onload = () => {
    if (cancelled) return;

    const sourceImage = originalMap?.image as
      | CanvasImageSource
      | undefined;

    const { width, height } = getImageSize(sourceImage);

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(width, 1024);
    canvas.height = Math.max(height, 1024);

    const context = canvas.getContext("2d");

    if (!context) {
      console.error(`[Artwork] Canvas unavailable: ${panelId}`);
      return;
    }

    // Draw the selected fabric colour as the base.
    context.globalCompositeOperation = "source-over";
    context.fillStyle = fabricColor;
    context.fillRect(0, 0, canvas.width, canvas.height);

    // Preserve the original fabric texture without affecting artwork.
    if (sourceImage) {
      try {
        context.globalCompositeOperation = "multiply";
        context.drawImage(
          sourceImage,
          0,
          0,
          canvas.width,
          canvas.height
        );
      } catch (error) {
        console.warn(
          `[Artwork] Could not copy fabric texture for ${panelId}:`,
          error
        );
      }
    }

    // Draw the artwork normally, preserving its original colours.
    context.globalCompositeOperation = "source-over";

    let minU = Infinity;
    let minV = Infinity;
    let maxU = -Infinity;
    let maxV = -Infinity;

    const start = group.start;
    const end = Math.min(
      group.start + group.count,
      uv.count
    );

    context.save();
    context.beginPath();

    for (
      let vertex = start;
      vertex + 2 < end;
      vertex += 3
    ) {
      const points = [vertex, vertex + 1, vertex + 2].map(
        (index) => {
          const u = uv.getX(index);
          const v = uv.getY(index);

          minU = Math.min(minU, u);
          maxU = Math.max(maxU, u);
          minV = Math.min(minV, v);
          maxV = Math.max(maxV, v);

          return {
            x: u * canvas.width,
            y: v * canvas.height,
          };
        }
      );

      context.moveTo(points[0].x, points[0].y);
      context.lineTo(points[1].x, points[1].y);
      context.lineTo(points[2].x, points[2].y);
      context.closePath();
    }

    context.clip();

    const drawX = minU * canvas.width;
    const drawY = minV * canvas.height;
    const drawWidth = (maxU - minU) * canvas.width;
    const drawHeight = (maxV - minV) * canvas.height;

    if (
      Number.isFinite(drawX) &&
      Number.isFinite(drawY) &&
      drawWidth > 0 &&
      drawHeight > 0
    ) {
      context.drawImage(
        image,
        drawX,
        drawY,
        drawWidth,
        drawHeight
      );
    }

    context.restore();

    if (cancelled) return;

    const texture = new THREE.CanvasTexture(canvas);

    copyTextureSettings(texture, originalMap);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;

    onReady(texture);
  };

  image.onerror = () => {
    if (!cancelled) {
      console.error(`[Artwork] Image failed to load: ${panelId}`);
    }
  };

  image.src = artworkUrl;

  return () => {
    cancelled = true;
    image.onload = null;
    image.onerror = null;
  };
}

function TentModel({
  path,
  panelConfigurations,
}: {
  path: string;
  panelConfigurations: PanelConfigurations;
}) {
  const { scene } = useGLTF(path);

  const generatedTextures = useRef(
    new Map<THREE.Material, THREE.CanvasTexture>()
  );

  // Prepare an independent model without modifying the cached GLTF.
  const prepared = useMemo<PreparedModel>(() => {
    const clonedScene = scene.clone(true);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];

    const originalMaps = new Map<
      THREE.Material,
      THREE.Texture | null
    >();

    clonedScene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      const sourceMaterials = Array.isArray(object.material)
        ? object.material
        : [object.material];

      const isFabric = sourceMaterials.some((material) => {
        const name = material.name.toLowerCase();

        return (
          name === "fabric_mat" ||
          name === "inner_fabric"
        );
      });

      if (!isFabric) return;

      const split = splitFabricGeometry(
        object.geometry,
        object.material
      );

      object.geometry = split.geometry;
      object.material = split.materials;

      geometries.push(split.geometry);
      materials.push(...split.materials);

      split.materials.forEach((material) => {
        const standardMaterial =
          material as THREE.MeshStandardMaterial;

        originalMaps.set(
          material,
          standardMaterial.map ?? null
        );
      });
    });

    return {
      scene: clonedScene,
      geometries,
      materials,
      originalMaps,
    };
  }, [scene]);

  const model = prepared.scene;

  // Apply fabric colours and artwork together.
  // This prevents a separate fabric-colour update from tinting text.
  useEffect(() => {
    const cancelImageLoads: Array<() => void> = [];

    model.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;

      const meshMaterials = Array.isArray(object.material)
        ? object.material
        : [object.material];

      meshMaterials.forEach((material, materialIndex) => {
        const panelId = getPanelIdFromMaterial(material);

        if (!panelId) return;

        if (!(material instanceof THREE.MeshStandardMaterial)) {
          return;
        }

        const panelConfig = panelConfigurations[panelId];
        const originalMap =
          prepared.originalMaps.get(material) ?? null;

        const previousTexture =
          generatedTextures.current.get(material);

        const artworkImage = panelConfig.artworkImage;

        // No artwork: restore the original fabric map and colour.
        if (!artworkImage) {
          material.map = originalMap;
          material.color.set(panelConfig.color);
          material.needsUpdate = true;

          if (previousTexture) {
            previousTexture.dispose();
            generatedTextures.current.delete(material);
          }

          return;
        }

        // Artwork exists: keep the material white.
        // Fabric colour is already composited into the generated texture.
        // This is the critical step that prevents text/logo tinting.
        material.color.set("#ffffff");

        const geometry = object.geometry;

        const group = geometry.groups.find(
          (item: GeometryGroup) =>
            item.materialIndex === materialIndex
        );

        if (!group) {
          console.warn(
            `[Artwork] No geometry group found for ${panelId}`,
            geometry.groups
          );
          return;
        }

        const cancel = createArtworkTexture(
          artworkImage,
          originalMap,
          geometry,
          group,
          panelId,
          panelConfig.color,
          (texture) => {
            if (!prepared.materials.includes(material)) {
              texture.dispose();
              return;
            }

            // Ignore an outdated image if the user has already changed it.
            const currentConfig = panelConfigurations[panelId];

            if (
              currentConfig.artworkImage !== artworkImage ||
              currentConfig.color !== panelConfig.color
            ) {
              texture.dispose();
              return;
            }

            // Replace the previous generated texture only after
            // the new texture is completely ready.
            const oldTexture =
              generatedTextures.current.get(material);

            material.map = texture;
            material.color.set("#ffffff");
            material.needsUpdate = true;

            generatedTextures.current.set(material, texture);

            if (oldTexture && oldTexture !== texture) {
              oldTexture.dispose();
            }

            console.log("[Artwork applied to 3D]", {
              panel: panelId,
              material: material.name,
              fabricColor: panelConfig.color,
              artworkPreserved: true,
            });
          }
        );

        cancelImageLoads.push(cancel);
      });
    });

    return () => {
      cancelImageLoads.forEach((cancel) => cancel());
    };
  }, [model, prepared, panelConfigurations]);

  // Dispose generated resources when this model is removed.
  useEffect(() => {
    return () => {
      generatedTextures.current.forEach((texture) => {
        texture.dispose();
      });

      generatedTextures.current.clear();

      prepared.geometries.forEach((geometry) => {
        geometry.dispose();
      });

      prepared.materials.forEach((material) => {
        material.dispose();
      });
    };
  }, [prepared]);

  return (
    <Center>
      <primitive object={model} />
    </Center>
  );
}

function LoadingMessage() {
  return (
    <Html center>
      <div style={{ color: "#333", whiteSpace: "nowrap" }}>
        Loading 3D model...
      </div>
    </Html>
  );
}

export default function TentPreview({
  size,
  panelConfigurations,
}: TentPreviewProps) {
  const modelPath = modelPaths[size];

  return (
    <div
      className="tent-preview-container"
      style={{
        width: "100%",
        height: "100%",
        minHeight: 420,
      }}
    >
      <Canvas
        camera={{ position: [5, 4, 6], fov: 40 }}
        shadows
        gl={{
          antialias: true,
          alpha: true,
          preserveDrawingBuffer: true,
        }}
      >
        <ambientLight intensity={1.5} />

        <directionalLight
          position={[5, 8, 5]}
          intensity={2}
          castShadow
        />

        <directionalLight
          position={[-5, 3, -5]}
          intensity={0.8}
        />

        {modelPath ? (
          <Suspense fallback={<LoadingMessage />}>
            <Bounds fit clip observe margin={1.3}>
              <TentModel
                path={modelPath}
                panelConfigurations={panelConfigurations}
              />
            </Bounds>
          </Suspense>
        ) : (
          <Html center>
            <div style={{ color: "#333", textAlign: "center" }}>
              No supplied 3D model for this size yet.
              <br />
              Available models: 5 × 5, 6.5 × 6.5 and 8 × 8 ft.
            </div>
          </Html>
        )}

        <OrbitControls
          makeDefault
          enablePan
          enableZoom
          minDistance={2}
          maxDistance={15}
        />
      </Canvas>
    </div>
  );
}
