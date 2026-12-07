export function isHorizontalFold(width, height, edge) {
  if (!edge) return false;
  return edge === "long" ? width >= height : width < height;
}

export function getProportionalFold(spreadAspect, edge) {
  const verticalAspect = spreadAspect / 2;
  const horizontalAspect = spreadAspect * 2;
  if (!edge) return { horizontal: false, panelAspect: verticalAspect };

  const verticalFits = verticalAspect === 1 || !isHorizontalFold(verticalAspect, 1, edge);
  const horizontalFits = horizontalAspect === 1 || isHorizontalFold(horizontalAspect, 1, edge);
  // When either axis works, halve the longer dimension of the spread.
  if (horizontalFits && (!verticalFits || spreadAspect < 1)) {
    return { horizontal: true, panelAspect: horizontalAspect };
  }
  if (verticalFits) return { horizontal: false, panelAspect: verticalAspect };
  return null;
}
