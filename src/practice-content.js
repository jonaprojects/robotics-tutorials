// Each entry gives a job and a visual clue without naming the part.
const positionShaft = ['Turn with the disk so the sensor can measure the joint’s motion.', 'A narrow metal rod through the center of the circular assembly.'];
const motorFrame = ['Hold the stationary pieces in alignment and support the turning assembly.', 'The broad fixed pieces around the outside of the motor.'];
const motorShaft = ['Carry the spinning motion out of the motor to a load.', 'A straight, narrow metal rod along the motor’s turning axis.'];

export const practiceContent = {
  brushed: {
    magnets: ['Make a fixed magnetic field that pushes on current-carrying wire.', 'Two long, curved blocks on opposite sides of the motor.'],
    winding: ['Carry current in loops that get pushed and twist the rotor.', 'A bundle of elongated copper-colored loops around the center.'],
    core: ['Guide the magnetic field through a stack of thin steel layers.', 'A thick central cylinder with many thin ridges.'],
    brushes: ['Feed current from the fixed wires through sliding contacts.', 'Two small, dark contact blocks near one end of the motor.'],
    commutator: ['Swap the connections to the spinning coils as the motor turns.', 'A short copper-colored ring divided into sections.'],
    shaft: motorShaft,
    housing: ['Support the rod on bearings so it stays centered as it spins.', 'Two broad circular plates with holes through their centers.'],
  },
  brushless: {
    coils: ['Create a moving magnetic field as the electronics switch them in sequence.', 'A stationary ring of copper-colored wire bundles.'],
    rotor: ['Follow the changing field with permanent magnets and turn the output.', 'A central cylinder with contrasting curved sections.'],
    shaft: motorShaft,
    housing: motorFrame,
  },
  stepper: {
    coils: ['Pull the turning assembly toward its next position when energized.', 'A ring of several copper-colored bundles outside the central cylinder.'],
    rotor: ['Line up at a series of stable angles as the active coils change.', 'A central cylinder with small teeth and a single position mark.'],
    shaft: motorShaft,
    housing: motorFrame,
  },
  servo: {
    housing: ['Keep the motor, gears, and sensor together in a protective case.', 'The broad rectangular shell with two mounting tabs.'],
    motor: ['Provide the turning force whenever the controller calls for a move.', 'A small cylinder tucked below the row of toothed wheels.'],
    gears: ['Carry the turning force to the output at a lower speed.', 'A row of three round pieces with teeth.'],
    sensor: ['Measure the current output angle so the controller can correct it.', 'A short circular piece behind the output stack.'],
    arm: ['Move the attached load to the requested angle.', 'A long, narrow lever coming out of the front.'],
  },
  induction: {
    coils: ['Use alternating currents to make a magnetic field rotate.', 'Copper-colored bundles arranged in a ring.'],
    rotor: ['Carry induced current in conducting bars and turn under the field’s push.', 'A central cylinder with long bars joined at both ends.'],
    shaft: motorShaft,
    housing: motorFrame,
    field: ['Show the field’s direction in this animation so you can compare it with the rotor.', 'A small bar floating near the front of the turning assembly.'],
  },
  gears: {
    'input-gear': ['Receive motion from the motor and push the larger wheel’s teeth.', 'The smaller of the two toothed wheels.'],
    'output-gear': ['Turn more slowly and deliver a stronger twist to the load.', 'The larger of the two toothed wheels.'],
    shaft: ['Carry the rotation of each wheel along its axis.', 'Two short metal rods lined up with the wheel centers.'],
  },
  bridge: {
    'power-rail': ['Bring current from the positive supply to the upper switches.', 'The long horizontal conductor along the top.'],
    switches: ['Choose which direction current crosses the motor by closing a diagonal pair.', 'Four small blocks arranged in two columns.'],
    motor: ['Convert the current through it into a twisting push.', 'The round element in the middle of the circuit.'],
    'return-rail': ['Carry current from the lower switches back to the power supply.', 'The long horizontal conductor along the bottom.'],
    wiring: ['Connect the switches and motor so current can follow a path through them.', 'The network of thin traces between the main items.'],
    board: ['Provide a surface to support the circuit components and traces.', 'The large flat rectangle under the circuit.'],
  },
  rotary: {
    disk: ['Let light pass at regular intervals as its slots go by.', 'A flat circular piece with many equally spaced openings.'],
    reader: ['Detect pulses of light as the slots pass by.', 'Small fixed pieces facing each other near the top of the disk.'],
    shaft: positionShaft,
  },
  linear: {
    scale: ['Provide evenly spaced reference marks for measuring straight-line travel.', 'A long, narrow strip with regularly spaced marks.'],
    readhead: ['Sense the marks as it moves along the strip.', 'A small rectangular block that sits over the marked strip.'],
    'optical-path': ['Show the route the sensing light takes between the strip and the detector.', 'The short gold-colored bar between the block and the marked strip.'],
  },
  absolute: {
    disk: ['Present a distinct light-and-dark code at each angle.', 'A round plate with three concentric tracks of light and dark marks.'],
    reader: ['Read the code across all three tracks to report the current angle.', 'The narrow sensing piece lined up across the coded tracks.'],
    shaft: positionShaft,
  },
};
