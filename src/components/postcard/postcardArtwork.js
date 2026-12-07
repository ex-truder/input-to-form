import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

const PAPER_COLOR = "#f6efe0";
const MAX_TEXTURE_SIZE = 2048;

function sampleArtwork(ctx, width, height, exterior, horizontal) {
  const panelWidth = horizontal ? width : width / 2;
  const panelHeight = horizontal ? height / 2 : height;
  const secondX = horizontal ? 0 : panelWidth;
  const secondY = horizontal ? panelHeight : 0;
  const roseX = exterior ? secondX : 0;
  const roseY = exterior ? secondY : 0;
  const unit = Math.min(panelWidth, panelHeight);
  const ink = exterior ? "#f8dcad" : "#8a372a";

  if (exterior) {
    ctx.fillStyle = "#702b24";
    ctx.fillRect(0, 0, panelWidth, panelHeight);
    ctx.fillStyle = "#8a372a";
    ctx.fillRect(secondX, secondY, panelWidth, panelHeight);
  }

  ctx.strokeStyle = ink;
  ctx.lineWidth = unit * 0.0016;
  for (let ring = 0; ring < 12; ring += 1) {
    const radius = unit * (0.06 + ring * 0.013);
    ctx.beginPath();
    ctx.ellipse(roseX + panelWidth / 2, roseY + panelHeight * 0.36, radius, radius * 0.68, -Math.PI / 5 + ring * 0.21, 0, 2 * Math.PI);
    ctx.stroke();
  }

  ctx.textAlign = "center";
  ctx.fillStyle = ink;
  if (exterior) {
    ctx.font = `${unit * 0.092}px Georgia, serif`;
    ctx.fillText("Warm wishes", secondX + panelWidth / 2, secondY + panelHeight * 0.68);
    ctx.font = `${unit * 0.025}px system-ui, sans-serif`;
    ctx.fillText("KUSTART STUDIO", panelWidth / 2, panelHeight * 0.89);
  } else {
    ctx.font = `${unit * 0.065}px Georgia, serif`;
    ctx.fillText("Wishing you", secondX + panelWidth / 2, secondY + panelHeight * 0.47);
    ctx.fillText("a bright season.", secondX + panelWidth / 2, secondY + panelHeight * 0.56);
  }
}

export async function readPostcardImage(file) {
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    return { image, name: file.name, aspect: image.naturalWidth / image.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function createArtworkTexture(upload, aspect, exterior, horizontal) {
  const canvas = document.createElement("canvas");
  const columns = horizontal ? 1 : 2;
  const rows = horizontal ? 2 : 1;
  canvas.width = columns * Math.max(1, Math.round(MAX_TEXTURE_SIZE * Math.min(aspect, 1) / columns));
  canvas.height = rows * Math.max(1, Math.round(MAX_TEXTURE_SIZE * Math.min(1 / aspect, 1) / rows));
  const { width, height } = canvas;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = PAPER_COLOR;
  ctx.fillRect(0, 0, width, height);

  if (upload) {
    const imageWidth = Math.min(width, height * upload.aspect);
    const imageHeight = Math.min(height, width / upload.aspect);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(upload.image, (width - imageWidth) / 2, (height - imageHeight) / 2, imageWidth, imageHeight);
  } else {
    sampleArtwork(ctx, width, height, exterior, horizontal);
  }

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function createPaperGrain(spreadWidth, height) {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const pixels = ctx.createImageData(size, size);
  let seed = 41;
  const heights = Float32Array.from({ length: size * size }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  });
  const at = (x, y) => heights[((y + size) % size) * size + (x + size) % size];

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const offset = (y * size + x) * 4;
      pixels.data[offset] = 128 + (at(x - 1, y) - at(x + 1, y)) * 27;
      pixels.data[offset + 1] = 128 + (at(x, y - 1) - at(x, y + 1)) * 21;
      pixels.data[offset + 2] = 254;
      pixels.data[offset + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);

  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(spreadWidth / 0.019, height / 0.019);
  return texture;
}
