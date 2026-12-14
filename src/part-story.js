import { rad, revolve, TAU, wrap } from './geometry.js';

export const storyDuration = 5.4;
const tale = (kind, parts, watch) => ({ kind, parts: parts.split(' '), watch });

export const stories = {
  brushed: {
    magnets: tale('field', 'magnets winding', 'Watch the fixed magnets set up a field where the copper winding turns.'),
    winding: tale('current', 'brushes commutator winding', 'Follow current from the brushes to the winding. The winding starts to turn.'),
    core: tale('field', 'magnets core winding', 'Watch the steel core turn with the winding while the magnets stay still.'),
    brushes: tale('current', 'brushes commutator winding', 'The brushes stand still. The copper sections slide past their contacts as the rotor turns.'),
    commutator: tale('current', 'brushes commutator winding', 'Follow the green arrows through one example coil. The commutator swaps which side of the coil receives current while the rotor keeps turning the same way.'),
    shaft: tale('motion', 'winding shaft', 'The shaft follows the rotor through the same angle. This is the motion you can use.'),
    housing: tale('support', 'housing shaft', 'The end plates stay fixed around the turning shaft. The bearings in their centers support it.'),
  },
  brushless: {
    coils: tale('field', 'coils rotor', 'Watch the bright coil pair change. This moves the field around the motor.'),
    rotor: tale('motion', 'rotor shaft', 'The red and blue rotor poles follow the field and turn the shaft.'),
    shaft: tale('motion', 'rotor shaft', 'The shaft and the magnets make the same turn together.'),
    housing: tale('support', 'housing coils', 'The frame and coil ring stay put as the rotor and shaft spin.'),
  },
  stepper: {
    coils: tale('field', 'coils rotor', 'Watch the active coils change, then the rotor line up one step at a time.'),
    rotor: tale('motion', 'rotor shaft', 'Count the separate moves of the toothed rotor. It settles between commands.'),
    shaft: tale('motion', 'rotor shaft', 'Each rotor step makes the shaft move through the same small angle.'),
    housing: tale('support', 'housing coils', 'Watch the frame keep the coil ring in place as the rotor steps.'),
  },
  servo: {
    housing: tale('support', 'housing motor', 'The case stays put while the motor and output arm move.'),
    motor: tale('motion', 'motor gears arm', 'Follow the motion from the motor through the gears to the arm.'),
    gears: tale('motion', 'motor gears arm', 'The gears pass on the motion. The motor turns farther than the arm for every move.'),
    sensor: tale('signal', 'arm sensor', 'Watch the arm get bumped. The sensor measures its angle, then the controller tells the motor to bring it back.'),
    arm: tale('motion', 'motor gears arm', 'Watch the arm travel to its new angle, then hold there.'),
  },
  induction: {
    coils: tale('field', 'coils field rotor', 'The bright region of coils changes around the stator. The field marker runs ahead of the rotor.'),
    rotor: tale('field', 'field rotor', 'The changing field induces current inside the cage. Watch the cage turn more slowly than the field marker.'),
    shaft: tale('motion', 'rotor shaft', 'Watch the cage and shaft turn together at the slower rotor speed.'),
    housing: tale('support', 'housing coils', 'The frame and coil ring stay fixed while the cage turns inside.'),
    field: tale('field', 'coils field rotor', 'Compare the teaching marker with the orange mark on the rotor. The gap in their speeds is slip.'),
  },
  gears: {
    'input-gear': tale('motion', 'input-gear output-gear', 'The small gear starts the motion. Its teeth carry the push to the output gear.'),
    'output-gear': tale('motion', 'input-gear output-gear', 'Compare the two rotations. The output turns more slowly and in the opposite direction.'),
    shaft: tale('motion', 'input-gear output-gear shaft', 'The shafts turn with the gears they carry. The output shaft inherits the slower rotation.'),
  },
  bridge: {
    'power-rail': tale('current', 'power-rail switches motor', 'Follow power from the top rail through the selected switches to the motor.'),
    switches: tale('current', 'power-rail switches motor', 'Watch the lit diagonal pair change. The motor reverses after the handoff.'),
    motor: tale('current', 'switches motor', 'Follow the arrows across the motor. Its turning direction changes when the current reverses.'),
    'return-rail': tale('current', 'motor wiring return-rail', 'After crossing the motor, current travels back through a switch to the return rail.'),
    wiring: tale('current', 'power-rail switches motor return-rail', 'Follow the full path. The highlighted connections change when the switch pair changes.'),
    board: tale('support', 'board switches', 'The board stays in place while the switches route current in either direction.'),
  },
  rotary: {
    disk: tale('motion', 'shaft disk', 'Watch the shaft turn the slotted disk. Each slot passes the fixed reader.'),
    reader: tale('signal', 'disk reader', 'Watch the readout switch between light passing and light blocked as the disk turns.'),
    shaft: tale('motion', 'shaft disk', 'The disk turns with the shaft. Counting the changes tells the robot how far the shaft moved.'),
  },
  linear: {
    scale: tale('signal', 'scale readhead', 'The marks stay fixed. Watch the detector pass them one by one.'),
    readhead: tale('motion', 'scale readhead', 'Watch the readhead travel along the ruler. The measurement follows its position.'),
    'optical-path': tale('signal', 'scale optical-path readhead', 'The readhead shines light onto the scale and senses the pattern. The gold bar marks the optical path.'),
  },
  absolute: {
    disk: tale('signal', 'disk reader', 'Watch the three-track pattern pass the reader. Each sector shows a different code.'),
    reader: tale('signal', 'disk reader', 'The reader loses power while the disk moves. When power returns, the reader reports the new angle.'),
    shaft: tale('motion', 'shaft disk', 'Turn the shaft and the disk follows. The code tells the robot the new angle within one turn.'),
  },
};

const ease = value => {
  const t = Math.max(0, Math.min(value, 1));
  return t * t * (3 - 2 * t);
};

export function storyState(id, part, elapsed, base) {
  const state = { ...base };
  const turn = Math.max(0, elapsed - .45);
  state.angle = base.angle + turn * 1.55;
  state.field = base.field + turn * 1.75;
  switch (id) {
    case 'stepper': {
      const beat = turn / 1.10;
      const count = Math.floor(beat);
      const phase = beat % 1;
      state.direction = 1;
      state.steps = base.steps + count + Number(phase >= .20);
      state.angle = base.angle + rad((count + ease((phase - .25) / .28)) * 45);
      break;
    }
    case 'servo':
      state.target = part === 'sensor' ? 60 : 120;
      state.actual = part === 'sensor'
        ? 60 + 41 * ease((elapsed - .9) * 5) * (1 - ease((elapsed - 1.7) / 2.15))
        : 25 + 95 * ease((elapsed - .75) / 3.35);
      state.angle = rad(state.actual);
      break;
    case 'brushless':
      state.field = state.angle + .55;
      break;
    case 'induction':
      state.load = 75;
      state.angle = base.angle + turn * 1.75 * (1 - (.05 + state.load * .0038));
      break;
    case 'bridge': {
      const switches = ['switches', 'motor', 'wiring', 'board'].includes(part);
      const reverse = switches && elapsed >= 2.75;
      state.mode = reverse ? -1 : 1;
      state.duty = 65;
      state.angle = base.angle + (reverse ? 2.3 - (elapsed - 2.75) : turn) * 1.55;
      break;
    }
    case 'rotary':
      state.ticks = base.ticks + Math.floor(turn * 4);
      state.angle = rad(wrap(state.ticks, 48) * 7.5);
      state.powered = wrap(state.ticks, 2) === 0;
      break;
    case 'linear':
      state.position = 10 + 80 * ease(turn / 4.7);
      break;
    case 'absolute':
      state.sector = wrap(base.sector + Math.floor(turn / .83), 8);
      state.angle = -rad(state.sector * 45);
      state.powered = part !== 'reader' || elapsed < 1.30 || elapsed > 3.55;
      break;
  }
  return state;
}

export function storyCue(id, part, elapsed, state) {
  const story = stories[id][part];
  const paths = directionalPaths(id, part, state);
  const arcs = (rotations[id]?.[part] ?? []).map(arc => arc.part === 'output-gear'
    ? { ...arc, radius: .61 * state.ratio + .18 }
    : arc);
  return {
    ...story,
    elapsed,
    paths,
    arcs,
    caption: paths?.caption ?? ({
      field: 'Magnetic interaction', current: 'Current path', motion: arcs.length ? 'Rotation' : 'Mechanical connection',
      signal: 'Readout relationship', support: 'Fixed support',
    })[story.kind],
    signalOn: (id !== 'absolute' && !(id === 'rotary' && part === 'reader')) || state.powered,
  };
}

// Each arc follows the axis and sign used by the corresponding model's rotation.
const spin = (part, axis, radius, sign = 1, center) => ({ part, axis, radius, sign, center });
const rotations = {
  brushed: {
    shaft: [spin('shaft', 'x', .45)],
  },
  brushless: {
    rotor: [spin('rotor', 'x', 1.03)], shaft: [spin('shaft', 'x', .45)],
  },
  stepper: {
    rotor: [spin('rotor', 'x', 1.03)], shaft: [spin('shaft', 'x', .45)],
  },
  servo: { arm: [spin('arm', 'z', 1.06, -1, [.94, .13, 1.37])] },
  induction: {
    shaft: [spin('shaft', 'x', .45)],
  },
  gears: {
    'input-gear': [spin('input-gear', 'z', .88), spin('output-gear', 'z', 1.4, -1)],
    'output-gear': [spin('input-gear', 'z', .88), spin('output-gear', 'z', 1.4, -1)],
  },
  rotary: { disk: [spin('disk', 'z', 1.62, 1, [-.48, -.1, .15])], shaft: [spin('disk', 'z', 1.62, 1, [-.48, -.1, .15])] },
  absolute: { shaft: [spin('disk', 'z', 1.62, -1, [-.48, -.1, .15])] },
};

function directionalPaths(id, part, state) {
  if (id === 'brushed' && part === 'magnets') {
    return {
      caption: 'Field from N to S',
      labels: [['N', 'magnets', [.27, 1.15, -.16]], ['S', 'magnets', [.27, -1.15, -.16]]],
      lines: [-.53, -.13, .27].map(x => [
        ['magnets', [x, 1.08, -.16]], ['magnets', [x, -1.08, -.16]],
      ]),
    };
  }
  if (id === 'brushed' && ['winding', 'brushes', 'commutator'].includes(part)) {
    const line = brushedCurrent(state.angle);
    return {
      caption: 'Current in one coil', moving: true, lines: [line],
      labels: [['+', ...line[0]], ['−', ...line.at(-1)]],
    };
  }
  if (id === 'bridge' && stories.bridge[part].kind === 'current') {
    return { caption: 'Drive-on current', moving: true, lines: [bridgePath(part, state.mode)] };
  }
  if (id === 'linear' && part === 'readhead') {
    const x = -2.94 + state.position * .0588;
    return { caption: 'Reader travel', lines: [[['readhead', [x - .65, .98, .04]], ['readhead', [x + .65, .98, .04]]]] };
  }
  return null;
}

function brushedCurrent(angle) {
  const brushAngle = .77;
  const coilAngle = angle + .16;
  const pole = Math.cos(coilAngle - brushAngle) >= 0 ? coilAngle : coilAngle + Math.PI;
  const opposite = pole + Math.PI;
  return [
    ['brushes', revolve([1.16, .84, 0], brushAngle)],
    ['commutator', revolve([1.16, .40, 0], brushAngle)],
    ['winding', revolve([.63, .80, 0], pole)],
    ['winding', revolve([-1.50, .80, 0], pole)],
    ['winding', revolve([-1.50, .80, 0], opposite)],
    ['winding', revolve([.63, .80, 0], opposite)],
    ['commutator', revolve([1.16, .40, 0], brushAngle + TAU / 2)],
    ['brushes', revolve([1.16, .84, 0], brushAngle + TAU / 2)],
  ];
}

function bridgePath(part, mode) {
  const source = -2.42 * mode;
  const sink = -source;
  const path = [
    ['power-rail', [0, 1.53, .04]],
    ['power-rail', [source, 1.53, .04]],
    ['switches', [source, .78, .22]],
    ['wiring', [source, 0, .04]],
    ['motor', [Math.sign(source) * .61, 0, .51]],
    ['motor', [Math.sign(sink) * .61, 0, .51]],
    ['wiring', [sink, 0, .04]],
    ['switches', [sink, -.78, .22]],
    ['return-rail', [sink, -1.53, .04]],
    ['return-rail', [0, -1.53, .04]],
  ];
  if (part === 'power-rail') return path.slice(0, 5);
  if (part === 'return-rail') return path.slice(5);
  if (part === 'motor') return path.slice(3, 7);
  return path;
}
