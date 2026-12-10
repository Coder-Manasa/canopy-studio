
import * as THREE from "three";
import type {
  PanelId,
  PanelLayer,
} from "../types/configuration";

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

const VALANCE_HEIGHT = 1.56;

type PanelSide =
  | "roof-front"
  | "roof-back"
  | "roof-left"
  | "roof-right"
  | "valance-front"
  | "valance-back"
  | "valance-left"
  | "valance-right";

type MaterialBucket = {
  materialIndex: number;
  panelId: PanelId;
  layer: PanelLayer;
  vertices: number[];
};

function getLayerFromMaterial(
  material: THREE.Material
): PanelLayer {
  return material.name.toLowerCase().includes("inner_fabric")
    ? "inner"
    : "outer";
}

function getPanelSide(
  y: number,
  normalX: number,
  normalZ: number
): PanelSide {
  const section = y > VALANCE_HEIGHT ? "roof" : "valance";

  let side: "front" | "back" | "left" | "right";

  if (Math.abs(normalX) > Math.abs(normalZ)) {
    side = normalX > 0 ? "right" : "left";
  } else {
    side = normalZ > 0 ? "front" : "back";
  }

  return `${section}-${side}` as PanelSide;
}

export function splitFabricGeometry(
  sourceGeometry: THREE.BufferGeometry,
  sourceMaterials: THREE.Material | THREE.Material[]
): {
  geometry: THREE.BufferGeometry;
  materials: THREE.Material[];
} {
  const geometry = sourceGeometry.index
    ? sourceGeometry.toNonIndexed()
    : sourceGeometry.clone();

  const position = geometry.getAttribute("position");

  if (!position) {
    geometry.dispose();
    throw new Error("Fabric geometry has no position attribute.");
  }

  const originalMaterials = Array.isArray(sourceMaterials)
    ? sourceMaterials
    : [sourceMaterials];

  const buckets = new Map<string, MaterialBucket>();

  const groups =
    geometry.groups.length > 0
      ? geometry.groups
      : [
          {
            start: 0,
            count: position.count,
            materialIndex: 0,
          },
        ];

  for (const group of groups) {
    const materialIndex = group.materialIndex ?? 0;
    const originalMaterial = originalMaterials[materialIndex];

    if (!originalMaterial) continue;

    const layer = getLayerFromMaterial(originalMaterial);

    const end = Math.min(
      group.start + group.count,
      position.count
    );

    for (
      let vertex = group.start;
      vertex + 2 < end;
      vertex += 3
    ) {
      const a = new THREE.Vector3(
        position.getX(vertex),
        position.getY(vertex),
        position.getZ(vertex)
      );

      const b = new THREE.Vector3(
        position.getX(vertex + 1),
        position.getY(vertex + 1),
        position.getZ(vertex + 1)
      );

      const c = new THREE.Vector3(
        position.getX(vertex + 2),
        position.getY(vertex + 2),
        position.getZ(vertex + 2)
      );

      // Use the triangle's own geometric face normal.
      const ab = new THREE.Vector3().subVectors(b, a);
      const ac = new THREE.Vector3().subVectors(c, a);

      const faceNormal = new THREE.Vector3()
        .crossVectors(ab, ac)
        .normalize();

      const centerY = (a.y + b.y + c.y) / 3;

      const side = getPanelSide(
        centerY,
        faceNormal.x,
        faceNormal.z
      );

      const panelId = `${layer}-${side}` as PanelId;

      // Combine all triangles belonging to the same logical panel,
      // even when the original GLB uses multiple material indices.
      const key = panelId;

      if (!buckets.has(key)) {
        buckets.set(key, {
          materialIndex,
          panelId,
          layer,
          vertices: [],
        });
      }

      buckets.get(key)!.vertices.push(
        vertex,
        vertex + 1,
        vertex + 2
      );
    }
  }

  const orderedBuckets: MaterialBucket[] = [];

  for (const layer of ["outer", "inner"] as PanelLayer[]) {
    for (const panelId of PANEL_IDS) {
      if (!panelId.startsWith(`${layer}-`)) continue;

      const bucket = buckets.get(panelId);

      if (bucket && bucket.vertices.length > 0) {
        orderedBuckets.push(bucket);
      }
    }
  }

  const resultGeometry = new THREE.BufferGeometry();

  // Preserve UVs, normals, and other existing attributes.
  for (const [attributeName, sourceAttribute] of Object.entries(
    geometry.attributes
  )) {
    const values: number[] = [];

    for (const bucket of orderedBuckets) {
      for (const vertex of bucket.vertices) {
        for (
          let component = 0;
          component < sourceAttribute.itemSize;
          component++
        ) {
          values.push(
            sourceAttribute.getComponent(vertex, component)
          );
        }
      }
    }

    resultGeometry.setAttribute(
      attributeName,
      new THREE.Float32BufferAttribute(
        values,
        sourceAttribute.itemSize,
        sourceAttribute.normalized
      )
    );
  }

  const resultMaterials: THREE.Material[] = [];
  let start = 0;

  for (const bucket of orderedBuckets) {
    const originalMaterial =
      originalMaterials[bucket.materialIndex];

    const material = originalMaterial.clone();

    material.name =
      `${originalMaterial.name}__${bucket.panelId}`;

    resultMaterials.push(material);

    const vertexCount = bucket.vertices.length;

    resultGeometry.addGroup(
      start,
      vertexCount,
      resultMaterials.length - 1
    );

    start += vertexCount;
  }

  resultGeometry.computeBoundingBox();
  resultGeometry.computeBoundingSphere();

  geometry.dispose();

  console.log(
    "[Canopy logical panels]",
    orderedBuckets.map((bucket) => ({
      panel: bucket.panelId,
      triangles: bucket.vertices.length / 3,
    }))
  );

  return {
    geometry: resultGeometry,
    materials: resultMaterials,
  };
}
