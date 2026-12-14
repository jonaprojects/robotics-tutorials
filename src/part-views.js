// Offsets move whole groups without rotating or resizing individual parts.
const offsets = {
  brushed: {
    magnets: [0, .91, -1.02], winding: [-.34, .10, .53], core: [-1.18, -1.11, -.06],
    brushes: [.77, .97, .07], commutator: [.50, -.18, .34], shaft: [.4, -1.79, .21],
    housing: [-.23, .07, -.82],
  },
  brushless: { coils: [-.43, .21, -.58], rotor: [1.52, .04, .42], shaft: [.18, -1.17, .25], housing: [-.71, -.11, -.52] },
  stepper: { coils: [-.43, .26, -.66], rotor: [1.48, .02, .33], shaft: [.15, -1.23, .25], housing: [-.68, -.14, -.58] },
  induction: { coils: [-.45, .24, -.61], rotor: [1.35, .02, .46], shaft: [.24, -1.31, .14], housing: [-.69, -.13, -.56], field: [.14, .23, .44] },
  servo: { housing: [-.67, -.31, -.58], motor: [-.46, -.28, .53], gears: [.03, .62, .20], sensor: [.59, -.41, .40], arm: [.55, .48, .44] },
  gears: { 'input-gear': [-.30, .10, .07], 'output-gear': [.25, .09, -.04], shaft: [.04, -.72, .87] },
  bridge: { board: [0, -.31, -.65], 'power-rail': [0, .49, .13], 'return-rail': [0, -.48, .13], switches: [0, .12, .62], motor: [0, .20, .50], wiring: [0, -.12, .14] },
  rotary: { disk: [0, -.02, .10], reader: [.39, .47, .31], shaft: [-.95, -.54, -.33] },
  linear: { scale: [0, -.33, -.27], readhead: [0, .29, .13], 'optical-path': [0, -.02, .10] },
  absolute: { disk: [0, -.02, .10], reader: [.40, .48, .30], shaft: [-.98, -.54, -.33] },
};

const origin = [0, 0, 0];
const emptyBounds = () => ({ min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });

function include(bounds, point) {
  for (let axis = 0; axis < 3; axis++) {
    bounds.min[axis] = Math.min(bounds.min[axis], point[axis]);
    bounds.max[axis] = Math.max(bounds.max[axis], point[axis]);
  }
}

const middle = ({ min, max }) => min.map((value, axis) => (value + max[axis]) / 2);

export function createPartLayout(id, mesh, spacing) {
  const translations = Object.fromEntries(Object.entries(offsets[id]).map(([part, offset]) => [
    part, offset.map(value => value * spacing),
  ]));
  const whole = emptyBounds();
  for (const { points, part } of mesh) {
    const shift = translations[part] ?? origin;
    for (const point of points) include(whole, point.map((value, axis) => value + shift[axis]));
  }
  const [width, height, depth] = whole.max.map((value, axis) => value - whole.min[axis]);
  return { translations, center: middle(whole), scale: Math.min(1.08, 7.7 / width, 4.1 / height, 5.7 / depth) };
}

export function partAnchors(mesh, parts) {
  const boxes = new Map(parts.map(part => [part, emptyBounds()]));
  for (const { points, part } of mesh) {
    const box = boxes.get(part);
    if (box) for (const point of points) include(box, point);
  }
  return parts.map(part => middle(boxes.get(part)));
}
