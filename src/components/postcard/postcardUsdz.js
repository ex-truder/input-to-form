import { USDZExporter } from "three/addons/exporters/USDZExporter.js";
import { strFromU8, strToU8, unzipSync, zipSync } from "three/addons/libs/fflate.module.js";

function packageUsdz(files) {
  let offset = 0;
  const aligned = {};
  for (const [name, data] of Object.entries(files)) {
    const headerEnd = offset + 30 + strToU8(name).length;
    // The local ZIP header must end on a 64-byte boundary. Extra fields take 4 bytes plus their payload.
    const padding = (64 - (headerEnd + 4) % 64) % 64;
    aligned[name] = [data, { extra: { 0x1986: new Uint8Array(padding) } }];
    offset = headerEnd + 4 + padding + data.length;
  }
  return zipSync(aligned, { level: 0 });
}

export async function exportPostcardUsdz(scene, hingeName, frames, framesPerSecond) {
  const usdz = await new USDZExporter().parseAsync(scene, { maxTextureSize: 2048, quickLookCompatible: true });
  const files = unzipSync(usdz);
  const original = strFromU8(files["model.usda"]);
  const hinge = new RegExp(`(def Xform "${hingeName}"\\s*\\{\\s*matrix4d xformOp:transform = [^\\r\\n]+\\s*)uniform token\\[\\] xformOpOrder = \\["xformOp:transform"\\]`);
  if (!hinge.test(original)) throw new Error("Hinge transform is missing from the USD export");

  const samples = frames.map(({ frame, angle }) => `        ${frame}: ${angle.toFixed(5)}`).join(",\n");
  const animated = original
    .replace('defaultPrim = "Root"', `defaultPrim = "Root"
  startTimeCode = 0
  endTimeCode = ${frames.at(-1).frame}
  timeCodesPerSecond = ${framesPerSecond}
  autoPlay = true
  playbackMode = "loop"`)
    .replace(hinge, (_, transform) => `${transform}float xformOp:rotateZ = 0
      float xformOp:rotateZ.timeSamples = {
${samples}
      }
      uniform token[] xformOpOrder = ["xformOp:transform", "xformOp:rotateZ"]`);
  files["model.usda"] = strToU8(animated);
  return new Blob([packageUsdz(files)], { type: "model/vnd.usdz+zip" });
}
