// grid-group.js
import Konva from 'https://esm.sh/konva@9';

/**
 * Create a grid as a Konva.Group and add it to `parent` (Layer or Group).
 * Returns the created Group.
 */
export default function addGridGroup(parent, opts = {}) {
  const {
    id = 'grid_group',
    name = 'grid_group',
    minor = 100,            // px between lines
    major = 5,              // every Nth line is "heavy" (>=2 to enable)
    minorColor = '#d0d5db',
    majorColor = '#9aa3af',
    width,                  // grid width; falls back to stage width
    height,                 // grid height; falls back to stage height
    moveToTop = true,
  } = opts ?? {};

  if (!(parent instanceof Konva.Layer || parent instanceof Konva.Group)) {
    throw new Error('addGridGroup: parent must be a Konva.Layer or Konva.Group');
  }

  const stage = parent.getStage?.();
  const W = width  ?? stage?.width?.()  ?? 0;
  const H = height ?? stage?.height?.() ?? 0;

  const group = new Konva.Group({ id, name, listening: false });
  const isHeavy = (i) => major > 1 && i % major === 0;

  // verticals
  for (let x = 0, i = 0; x <= W; x += minor, i++) {
    group.add(new Konva.Line({
      points: [x + 0.5, 0, x + 0.5, H],
      stroke: isHeavy(i) ? majorColor : minorColor,
      strokeWidth: isHeavy(i) ? 2 : 1,
      listening: false,
    }));
  }
  // horizontals
  for (let y = 0, j = 0; y <= H; y += minor, j++) {
    group.add(new Konva.Line({
      points: [0, y + 0.5, W, y + 0.5],
      stroke: isHeavy(j) ? majorColor : minorColor,
      strokeWidth: isHeavy(j) ? 2 : 1,
      listening: false,
    }));
  }

  parent.add(group);
  
  if (moveToTop) group.moveToTop();
  parent.getLayer()?.batchDraw();
  
  return group;
}
