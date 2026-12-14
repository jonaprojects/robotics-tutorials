import { TAU, wrap, surface, box, cylinder, tube, revolve, merge, bar } from './geometry.js';

export function defaultModelState(id) {
  return {
    angle: id === 'brushed' ? .45 : 0, field: 0, steps: 0,
    ratio: 3, mode: 1, duty: 50, position: 35, powered: true,
  };
}

const shaft = (mesh, start = -3.65, end = 3.62) => {
  const rod = surface('shaft');
  cylinder(rod, start, end, .145, 'silver', 20);
  cylinder(rod, end - .57, end - .45, .196, 'steel', 20);
  box(rod, [end - .17, .146, 0], [.28, .045, .096], 'steel');
  merge(mesh, rod);
};

function around(mesh, count, angle, draw) {
  for (let i = 0; i < count; i++) {
    const piece = surface();
    draw(piece, i);
    merge(mesh, piece, point => revolve(point, angle + TAU * i / count));
  }
}

function bracket(mesh, x) {
  tube(mesh, x - .16, x + .16, .99, 1.33, 'navy');
  tube(mesh, x + .15, x + .21, 1.06, 1.35, 'blue');
  tube(mesh, x + .20, x + .24, 1.29, 1.34, 'steel');
  cylinder(mesh, x - .2, x + .25, .36, 'blue');
  tube(mesh, x + .24, x + .29, .16, .3, 'silver');
  around(mesh, 4, Math.PI / 4, (part) => {
    box(part, [x, .66, 0], [.27, .78, .13], 'navy');
  });
  around(mesh, 4, 0, (part) => {
    box(part, [x, 1.32, 0], [.30, .18, .23], 'navy');
    box(part, [x + .18, 1.34, 0], [.07, .115, .12], 'silver');
  });
}

function brushed({ angle }) {
  const mesh = surface('housing'), rotor = surface('core');
  const winding = surface('winding'), commutator = surface('commutator');
  shaft(rotor, -3.55, 3.22);
  tube(rotor, -1.55, .69, .145, .65, 'navy');
  for (let x = -1.49; x < .72; x += .115) {
    tube(rotor, x, x + .021, .648, .661, 'steel', 0, TAU, 20);
  }
  around(winding, 5, .16, part => {
    box(part, [-.43, .70, 0], [2.29, .23, .42], 'copper');
    for (const offset of [-.17, -.105, -.035, .035, .105, .17]) {
      box(part, [-.43, .818, offset], [2.11, .042, .044], 'copper');
    }
    box(part, [.64, .52, 0], [.11, .50, .39], 'copper');
    box(part, [-1.51, .52, 0], [.11, .50, .39], 'copper');
    box(part, [.402, .826, 0], [.085, .033, .44], 'gold');
    box(part, [-1.26, .826, 0], [.085, .033, .44], 'gold');
  });
  tube(commutator, .78, 1.47, .145, .33, 'navy');
  for (let i = 0; i < 6; i++) {
    tube(commutator, .78, 1.44, .31, .4, 'gold', i * TAU / 6 + .045, (i + 1) * TAU / 6 - .045, 6);
  }
  merge(rotor, winding);
  merge(rotor, commutator);
  merge(mesh, rotor, point => revolve(point, angle));
  const magnets = surface('magnets');
  for (const [start, end, color] of [[-1.25, .27, 'red'], [2.88, 4.25, 'blue']]) {
    tube(magnets, -1.77, .60, 1.09, 1.44, color, start, end, 17);
    for (const x of [-1.73, .53]) {
      tube(magnets, x, x + .05, 1.08, 1.455, color, start, end, 17);
    }
    tube(magnets, -1.64, .47, 1.445, 1.48, 'navy', start + .13, start + .22, 3);
    tube(magnets, -1.64, .47, 1.445, 1.48, 'navy', end - .20, end - .12, 3);
  }
  merge(mesh, magnets);
  bracket(mesh, 2.0);
  bracket(mesh, -2.02);
  const brushes = surface('brushes');
  box(brushes, [1.16, .56, 0], [.37, .33, .24], 'navy');
  box(brushes, [1.16, .77, 0], [.41, .17, .28], 'navy');
  box(brushes, [1.16, .879, 0], [.18, .10, .12], 'gold');
  merge(mesh, brushes, point => revolve(point, .77));
  merge(mesh, brushes, point => revolve(point, .77 + Math.PI));
  return mesh;
}

function fieldMotor(kind, { angle, field, steps }) {
  const mesh = surface('housing'), moving = surface('rotor'), coils = surface('coils');
  const count = kind === 'stepper' ? 8 : 6;
  const phase = kind === 'stepper' ? wrap(steps, 4) : Math.floor(wrap(field, TAU) / (TAU / 6)) % 3;
  shaft(moving, -2.79, 2.76);
  bracket(mesh, -1.5);
  tube(mesh, -1.22, -1.05, 1.33, 1.92, 'blue');
  tube(mesh, -1.23, -.99, 1.86, 1.95, 'navy');
  around(coils, count, 0, (piece, i) => {
    const active = i % (count / 2) === phase;
    box(piece, [-.26, 1.54, 0], [1.66, .47, .40], 'navy');
    for (let x = -.99; x <= .48; x += .115) {
      box(piece, [x, 1.55, 0], [.085, .57, .55], 'copper');
      if (active) box(piece, [x, 1.85, 0], [.075, .065, .49], 'gold');
    }
  });
  if (kind === 'brushless') {
    cylinder(moving, -.98, .94, .67, 'navy');
    tube(moving, -.96, .96, .67, .83, 'red', -1.42, 1.42, 17);
    tube(moving, -.96, .96, .67, .83, 'blue', 1.72, 4.56, 17);
  }
  if (kind === 'stepper') {
    cylinder(moving, -.93, .89, .70, 'teal');
    around(moving, 12, 0, piece => box(piece, [-.02, .72, 0], [1.81, .23, .13], 'teal'));
    box(moving, [.87, .88, 0], [.12, .16, .16], 'green');
  }
  if (kind === 'induction') {
    cylinder(moving, -.84, .84, .55, 'steel');
    around(moving, 12, 0, piece => box(piece, [0, .66, 0], [1.81, .15, .13], 'gold'));
    tube(moving, -.99, -.85, .46, .78, 'gold');
    tube(moving, .85, .99, .46, .78, 'gold');
    box(moving, [1.005, .66, 0], [.055, .14, .14], 'copper');
    const marker = surface('field');
    box(marker, [1.04, 1.32, 0], [.13, .53, .14], 'teal');
    merge(mesh, marker, point => revolve(point, field));
  }
  merge(mesh, coils);
  merge(mesh, moving, point => revolve(point, angle));
  return mesh;
}

function gear(radius, teeth, depth, material, part) {
  const mesh = surface(part);
  tube(mesh, -depth / 2, depth / 2, .22, radius - .11, material, 0, TAU, teeth * 4);
  tube(mesh, -depth / 2, depth / 2, .205, .33, 'steel');
  around(mesh, teeth, 0, part => box(part, [0, radius - .065, 0], [depth, .225, radius * TAU / teeth * .43], material));
  return mesh;
}

function front(mesh, part, x, y, z, angle = 0) {
  return merge(mesh, part, point => {
    const [depth, up, side] = revolve(point, angle);
    return [x - side, y + up, z + depth];
  });
}

const gearCache = new Map();
function driveGear(radius, teeth, depth, material, part) {
  const key = [radius, teeth, depth, material, part].join();
  if (!gearCache.has(key)) gearCache.set(key, gear(radius, teeth, depth, material, part));
  return gearCache.get(key);
}

function gears({ angle, ratio }) {
  const mesh = surface(), pin = surface('shaft');
  const large = .61 * ratio;
  const distance = .61 + large;
  cylinder(pin, -.65, .97, .19, 'silver');
  cylinder(pin, .48, .63, .26, 'steel');
  box(pin, [.76, .19, 0], [.31, .065, .085], 'steel');
  front(mesh, driveGear(.61, 12, .59, 'copper', 'input-gear'), -distance * .62, -.12, 0, angle);
  front(mesh, driveGear(large, ratio * 12, .58, 'teal', 'output-gear'), distance * .38, -.12, 0, Math.PI / (ratio * 12) - angle / ratio);
  front(mesh, pin, -distance * .62, -.12, 0, angle);
  front(mesh, pin, distance * .38, -.12, 0, -angle / ratio);
  return mesh;
}

function servo({ angle }) {
  const mesh = surface('housing'), motor = surface('motor'), arm = surface('arm'), sensor = surface('sensor');
  box(mesh, [-.16, -.59, -.59], [3.13, 1.94, .25], 'blue');
  box(mesh, [-.16, -1.51, -.05], [3.13, .19, 1.29], 'blue');
  box(mesh, [-1.65, -.60, -.07], [.15, 1.99, 1.29], 'navy');
  box(mesh, [1.35, -.68, -.11], [.16, 1.80, 1.2], 'navy');
  box(mesh, [-1.87, -1.41, -.05], [.59, .14, 1.10], 'blue');
  box(mesh, [1.52, -1.41, -.05], [.59, .14, 1.10], 'blue');
  cylinder(motor, -.28, .55, .39, 'copper');
  cylinder(motor, .54, .64, .40, 'silver');
  front(mesh, motor, -.91, -.85, .02);
  front(mesh, driveGear(.34, 10, .15, 'copper', 'gears'), -.85, -.36, .54, angle * 4);
  front(mesh, driveGear(.53, 15, .20, 'copper', 'gears'), -.09, .03, .54, -angle * 2.4);
  front(mesh, driveGear(.54, 15, .24, 'copper', 'gears'), .94, .13, .55, angle);
  cylinder(sensor, -.15, .05, .38, 'teal');
  front(mesh, sensor, .94, .13, .1);
  cylinder(arm, .1, .79, .21, 'silver');
  box(arm, [.83, .83, 0], [.17, 1.77, .29], 'silver');
  for (let i = 0; i < 4; i++) box(arm, [.923, .49 + i * .28, 0], [.025, .10, .12], 'navy');
  front(mesh, arm, .94, .13, .54, -angle);
  return mesh;
}

function bridge({ mode, duty, angle }) {
  const mesh = surface('board'), motor = surface('motor');
  const left = -2.42, right = 2.42;
  const direction = duty ? mode : 0;
  box(mesh, [0, 0, -.35], [6.85, 4.02, .28], 'navy');
  box(mesh, [0, 0, -.19], [6.64, 3.83, .05], 'blue');
  const line = (a, b, material, part = 'wiring') => {
    const trace = surface(part);
    bar(trace, [...a, -.07], [...b, -.07], .08, material);
    merge(mesh, trace);
  };
  line([left, 1.53], [right, 1.53], 'orange', 'power-rail');
  line([left, -1.53], [right, -1.53], 'silver', 'return-rail');
  const switches = surface('switches');
  for (const side of [-1, 1]) {
    for (const top of [-1, 1]) {
      const x = side * right, y = top * .78;
      const live = direction === -side * top;
      line([x, 1.53 * top], [x, y + .25 * top], live ? 'green' : 'steel');
      line([x, 0], [x, y - .25 * top], live ? 'green' : 'steel');
      box(switches, [x, y, .04], [.48, .49, .28], live ? 'green' : 'dark');
      box(switches, [x, y, .197], [.19, .14, .04], live ? 'gold' : 'steel');
    }
    line([side * right, 0], [side * .63, 0], direction ? 'green' : 'steel');
  }
  merge(mesh, switches);
  cylinder(motor, -.34, .23, .62, 'silver');
  tube(motor, .23, .29, .45, .62, 'navy');
  cylinder(motor, .25, .48, .13, 'gold');
  box(motor, [.35, .29, 0], [.11, .40, .09], 'copper');
  front(mesh, motor, 0, 0, .26, angle);
  return mesh;
}

function rotary({ angle, powered = true }, absolute = false) {
  const mesh = surface('reader'), disk = surface('disk'), spindle = surface('shaft');
  const depth = .19;
  cylinder(spindle, -1, 1.34, .16, 'silver');
  tube(disk, -.12, .11, .16, absolute ? 1.48 : 1.07, 'blue');
  if (absolute) {
    for (let i = 0; i < 8; i++) {
      const code = i ^ (i >> 1);
      for (let track = 0; track < 3; track++) {
        const r = .60 + track * .28;
        tube(disk, .12, .145, r, r + .23, code & (1 << (2 - track)) ? 'ivory' : 'navy', i * TAU / 8 - TAU / 16 + .018, (i + 1) * TAU / 8 - TAU / 16 - .018, 8);
      }
    }
    tube(disk, .12, .145, 1.44, 1.48, 'steel');
  } else {
    tube(disk, -.11, .11, 1.35, 1.49, 'blue');
    for (let i = 0; i < 24; i++) {
      tube(disk, -.11, .11, 1.065, 1.355, 'blue', i * TAU / 24 + .064, (i + 1) * TAU / 24 - .064, 3);
    }
  }
  box(disk, [.148, 1.37, 0], [.03, .16, .066], 'copper');
  front(mesh, spindle, -.48, -.10, 0, angle);
  front(mesh, disk, -.48, -.10, 0, angle);
  const readerTop = absolute ? 1.04 : 1.12;
  box(mesh, [-.48, 1.56, depth], [.47, .31, .43], 'navy');
  box(mesh, [-.48, readerTop, depth], [.29, absolute ? .83 : .43, .25], 'teal');
  for (const dy of absolute ? [-.28, 0, .28] : [0]) {
    box(mesh, [-.48, (absolute ? .89 : readerTop) + dy, depth + .14], [.14, .095, .06], powered ? 'green' : 'steel');
  }
  box(mesh, [-.48, absolute ? .89 : 1.12, -.30 - depth], [.39, absolute ? .82 : .38, .25], 'navy');
  box(mesh, [.22, 1.6, depth], [1.04, .12, .11], 'steel');
  return mesh;
}

function linear({ position }) {
  const mesh = surface('scale'), head = surface('readhead'), beam = surface('optical-path');
  box(mesh, [0, -.76, .03], [6.91, .43, .89], 'navy');
  box(mesh, [0, -.48, .03], [6.75, .21, .82], 'blue');
  box(mesh, [0, -.35, .04], [6.35, .065, .62], 'steel');
  for (let i = 0; i <= 20; i++) {
    box(mesh, [-2.94 + i * .294, -.308, .12], [.054, .03, i % 5 === 0 ? .45 : .30], 'navy');
  }
  for (const side of [-1, 1]) {
    box(mesh, [side * 3.22, -.56, .03], [.25, .45, 1.04], 'silver');
  }
  const x = -2.94 + position * .0588;
  box(head, [x, .43, .035], [.94, .49, .82], 'teal');
  box(head, [x, .71, .035], [.75, .11, .65], 'navy');
  box(head, [x, .38, .46], [.46, .17, .055], 'green');
  box(beam, [x, -.045, .03], [.08, .43, .08], 'gold');
  merge(mesh, head);
  merge(mesh, beam);
  return mesh;
}

export const models = {
  brushed, brushless: state => fieldMotor('brushless', state),
  stepper: state => fieldMotor('stepper', state),
  induction: state => fieldMotor('induction', state),
  gears, servo, bridge, rotary, linear, absolute: state => rotary(state, true),
};
