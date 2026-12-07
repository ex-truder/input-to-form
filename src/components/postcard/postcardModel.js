import {
  AnimationClip, BoxGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry,
  Quaternion, QuaternionKeyframeTrack, Scene, Vector3,
} from "three";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { createArtworkTexture, createPaperGrain } from "./postcardArtwork.js";

const PAPER_THICKNESS = 0.00055;
const MAX_ANGLE = 176;
const CYCLE_SECONDS = 7.5;
const FRAMES_PER_SECOND = 24;
const ease = (value) => {
  const clamped = Math.max(0, Math.min(1, value));
  return clamped * clamped * (3 - 2 * clamped);
};

function openingAngle(time) {
  return MAX_ANGLE * (ease((time - 0.7) / 2.45) - ease((time - 4.65) / 2.25));
}

const hingeFrames = Array.from({ length: CYCLE_SECONDS * FRAMES_PER_SECOND + 1 }, (_, frame) => {
  const time = frame / FRAMES_PER_SECOND;
  return { frame, time, angle: openingAngle(time) };
});

function printedFace(width, height, material, top, horizontal) {
  const geometry = new PlaneGeometry(width, height);
  geometry.rotateX(top ? -Math.PI / 2 : Math.PI / 2);
  const { position, uv } = geometry.attributes;

  for (let i = 0; i < position.count; i += 1) {
    const across = position.getX(i) / width + 0.5;
    const fromHinge = 0.5 + (top ? across : -across) / 2;
    const along = 0.5 - position.getZ(i) / height;
    uv.setXY(i, horizontal ? along : fromHinge, horizontal ? 1 - fromHinge : along);
  }

  const face = new Mesh(geometry, material);
  face.position.y = top ? PAPER_THICKNESS / 2 : -PAPER_THICKNESS / 2;
  return face;
}

function paperPanel(width, height, edgeMaterial) {
  const panel = new Group();
  panel.position.set(width / 2, PAPER_THICKNESS / 2, 0);

  const box = new BoxGeometry(width, PAPER_THICKNESS, height);
  // Keep the four cut edges. The two broad sides are the printed faces.
  box.setIndex([0, 1, 4, 5].flatMap(face => {
    const { start, count } = box.groups[face];
    return Array.from(box.index.array.slice(start, start + count));
  }));
  box.clearGroups();
  panel.add(new Mesh(box, edgeMaterial));
  return panel;
}

export async function buildPostcard({ widthMm, heightMm, horizontal = false, exterior, interior }, quickLook) {
  const width = widthMm / 1000;
  const height = heightMm / 1000;
  const acrossFold = horizontal ? height : width;
  const alongFold = horizontal ? width : height;
  const spreadWidth = horizontal ? width : 2 * width;
  const spreadHeight = horizontal ? 2 * height : height;
  const aspect = spreadWidth / spreadHeight;
  const grain = createPaperGrain(spreadWidth, spreadHeight);
  const exteriorMap = createArtworkTexture(exterior, aspect, true, horizontal);
  const interiorMap = createArtworkTexture(interior, aspect, false, horizontal);
  const outside = new MeshStandardMaterial({ map: exteriorMap, normalMap: grain, roughness: 0.89 });
  const inside = new MeshStandardMaterial({ map: interiorMap, normalMap: grain, roughness: 0.89 });
  const edges = new MeshStandardMaterial({ color: "#e5d7bc", roughness: 0.95 });

  const back = paperPanel(acrossFold, alongFold, edges);
  back.name = "BackPanel";
  back.add(printedFace(acrossFold, alongFold, inside, true, horizontal));
  back.add(printedFace(acrossFold, alongFold, outside, false, horizontal));

  const cover = paperPanel(acrossFold, alongFold, edges);
  cover.name = "FrontPanel";
  cover.add(printedFace(acrossFold, alongFold, outside, true, horizontal));
  cover.add(printedFace(acrossFold, alongFold, inside, false, horizontal));

  const hinge = new Group();
  hinge.name = "PostcardHinge";
  hinge.position.y = PAPER_THICKNESS;
  // Frame the browser viewer using the spread at its widest point.
  hinge.rotation.z = MAX_ANGLE * Math.PI / 180;
  hinge.add(cover);

  const scene = new Scene();
  scene.name = "Postcard";
  const card = new Group();
  card.name = "Card";
  if (horizontal) card.rotation.y = -Math.PI / 2;
  card.add(back, hinge);
  scene.add(card);
  scene.updateMatrixWorld(true);

  const axis = new Vector3(0, 0, 1);
  const rotation = new Quaternion();
  const track = new QuaternionKeyframeTrack(
    `${hinge.name}.quaternion`,
    hingeFrames.map(({ time }) => time),
    hingeFrames.flatMap(({ angle }) => rotation.setFromAxisAngle(axis, angle * Math.PI / 180).toArray()),
  ).optimize();
  const clip = new AnimationClip("Open and close", CYCLE_SECONDS, [track]);

  try {
    const glb = await new GLTFExporter().parseAsync(scene, { binary: true, animations: [clip] });
    let usdz = null;
    if (quickLook) {
      try {
        const { exportPostcardUsdz } = await import("./postcardUsdz.js");
        hinge.rotation.z = 0;
        scene.updateMatrixWorld(true);
        usdz = await exportPostcardUsdz(scene, hinge.name, hingeFrames, FRAMES_PER_SECOND);
      } catch (error) {
        console.error("Could not export the postcard for Quick Look", error);
      }
    }

    return { glb: new Blob([glb], { type: "model/gltf-binary" }), usdz };
  } finally {
    scene.traverse(object => object.geometry?.dispose());
    [outside, inside, edges, exteriorMap, interiorMap, grain].forEach(resource => resource.dispose());
  }
}
