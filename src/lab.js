import { colors } from './lessons.js';
import { rad, render, wrap } from './geometry.js';
import { defaultModelState, models } from './models.js';
import { bindOrbit, cameraControls } from './orbit.js';
import { createPartLayout } from './part-views.js';
import { stories, storyCue, storyDuration, storyState } from './part-story.js';

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const cameraDefaults = {
  brushed: [.44, .31], brushless: [.62, .35], stepper: [.7, .3], induction: [.59, .34],
  servo: [.37, .36], gears: [.27, .43], bridge: [.18, .28], rotary: [.48, .31],
  linear: [.39, .55], absolute: [.30, .25],
};

const button = (action, label, { icon = '', primary = false, pressed } = {}) =>
  `<button class="lab-button${primary ? ' primary' : ''}" type="button" data-action="${action}"${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}>${icon ? `<span aria-hidden="true">${icon}</span> ` : ''}${label}</button>`;

const slider = (input, label, min, max, value, step, suffix) =>
  `<label class="slider"><span>${label} <output data-value="${input}">${value}${suffix}</output></span><input data-input="${input}" type="range" min="${min}" max="${max}" value="${value}" step="${step}"></label>`;

function stateFor(id) {
  return {
    ...defaultModelState(id), speed: 45,
    running: ['brushed', 'brushless', 'induction', 'gears'].includes(id) && !reducedMotion(),
    feedback: true, direction: 1, target: 45, actual: 0,
    load: 45, sector: 0, ticks: 0, zero: 0,
  };
}

function controls(id, state) {
  const playback = button('play', state.running ? 'Pause' : 'Play', { icon: state.running ? 'Ⅱ' : '▶', pressed: state.running });
  const reverse = button('reverse', 'Reverse', { icon: '↺' });
  if (id === 'stepper') return button('step', 'Single step', { primary: true, icon: '▸' }) + reverse;
  if (id === 'servo') return button('feedback', 'Feedback', { primary: true, pressed: true }) +
    button('bump', 'Bump arm') + slider('target', 'Set angle', 0, 180, 45, 1, '°');
  if (id === 'bridge') return button('forward', 'Forward', { pressed: true }) +
    button('backward', 'Reverse', { pressed: false }) + button('coast', 'Coast', { pressed: false }) +
    slider('duty', 'PWM duty', 0, 100, 50, 5, '%');
  if (id === 'gears') return playback +
    `<label class="ratio">Gear ratio <select data-input="ratio"><option value="2">2 to 1</option><option value="3" selected>3 to 1</option></select></label>`;
  if (id === 'rotary') return button('back', 'Turn left') + button('advance', 'Turn right', { primary: true }) + button('zero', 'Zero count');
  if (id === 'linear') return slider('position', 'Carriage position', 0, 100, 35, 5, ' mm');
  if (id === 'absolute') return button('power', 'Power', { primary: true, pressed: true }) + slider('sector', 'Disk sector', 0, 7, 0, 1, '');
  if (id === 'induction') return playback + slider('load', 'Simulated load', 0, 100, 45, 1, '%');
  return playback + reverse + slider('speed', 'Speed', 0, 100, 45, 1, '%');
}

function readout(id, s) {
  if (id === 'stepper') return `Steps ${s.steps} · Angle ${wrap(Math.round(s.angle * 180 / Math.PI), 360)}° · ${s.direction === 1 ? 'Forward' : 'Reverse'}`;
  if (id === 'servo') return `Target ${s.target}° · Actual ${Math.round(s.actual)}° · Feedback ${s.feedback ? 'on' : 'off'}`;
  if (id === 'bridge') return s.mode && s.duty ? `${s.mode > 0 ? 'Forward' : 'Reverse'} · ${s.duty}% on-time` : 'Coasting · Drive off';
  if (id === 'induction') return `Simulated slip ${Math.round(s.load * .38 + 5)}%`;
  if (id === 'gears') return `12 input teeth · ${s.ratio * 12} output teeth`;
  if (id === 'rotary') return `Count ${Math.floor(s.ticks / 2) - s.zero} · Light ${wrap(s.ticks, 2) === 0 ? 'passes' : 'blocked'}`;
  if (id === 'linear') return `${Math.round(s.position)} mm · ${Math.floor(s.position / 5)} marks from start`;
  if (id === 'absolute') {
    const gray = (s.sector ^ (s.sector >> 1)).toString(2).padStart(3, '0');
    return s.powered ? `Code ${gray} · Angle ${s.sector * 45}°` : 'Power off · No reading';
  }
  return `${s.running && s.speed ? 'Running' : 'Paused'} · ${s.direction === 1 ? 'Forward' : 'Reverse'}`;
}

function template(lesson, state) {
  const { id, title, parts } = lesson;
  return `<section class="lab" aria-label="${title} interactive lab">
    <div class="stage">
      <div class="stage-label">
        <span class="live-dot"></span> <span data-stage-mode>INTERACTIVE 3D</span>
        <span class="stage-focus" data-focus-label hidden></span>
      </div>
      <div class="cue-label" data-cue-label hidden></div>
      <div class="tour-launch">${button('tour-start', 'Start part tour', { primary: true })}</div>
      <canvas tabindex="0" aria-label="${title} 3D model. Arrow keys to orbit, plus and minus to zoom, Home to reset." aria-describedby="orbit-help"></canvas>
      ${cameraControls('orbit-help')}
    </div>
    <div class="control-panel">
      <div class="controls">
        <div class="simulation-controls" data-simulation>${controls(id, state)}</div>
        <button class="lab-button" type="button" data-action="spread" aria-controls="part-tour" aria-expanded="false">Explode view</button>
        <div class="simulation-controls" data-spacing hidden>${slider('spacing', 'Part spacing', 0, 140, 100, 5, '%')}</div>
      </div>
      <div class="instrument"><span data-readout>${readout(id, state)}</span>
        ${id === 'bridge' ? '<span class="pulse" role="img" aria-label="PWM waveform"><i></i><i></i><i></i></span>' : ''}
      </div>
      <section class="part-tour" id="part-tour" aria-label="3D part tour" hidden>
        <div class="tour-controls">
          ${button('tour-previous', 'Previous part')}
          ${button('tour-next', 'Next part', { primary: true })}
          ${button('tour-overview', 'All parts')}
          ${button('story-play', 'Pause animation')}
        </div>
        <div class="tour-copy" aria-live="polite" aria-atomic="true">
          <p class="tour-progress" data-tour-progress hidden></p>
          <h3 data-tour-title></h3>
          <p data-tour-detail></p>
          <p class="tour-watch" data-tour-watch hidden></p>
        </div>
        <div class="story-playback" data-story-playback hidden>
          <progress max="${storyDuration}" value="0" aria-label="Animation progress"></progress>
          <span data-story-reading></span>
        </div>
      </section>
      <div class="legend" aria-label="Inspect a part">
        ${parts.map(([id, color, label]) => `<button type="button" data-part="${id}" aria-pressed="false"><i style="--part:${colors[color]}"></i>${label}</button>`).join('')}
      </div>
      <p class="part-description" aria-live="polite" hidden></p>
      <p class="cue-key" data-cue-key hidden>Solid arrows show direction. Dotted lines connect parts that work together.</p>
    </div>
  </section>`;
}

export function mountLab(host, lesson) {
  const { id, parts } = lesson;
  const state = stateFor(id);
  const [yaw, pitch] = cameraDefaults[id];
  const originalCamera = { yaw, pitch, zoom: 1.08 };
  const camera = { ...originalCamera };
  host.innerHTML = template(lesson, state);
  const lab = host.firstElementChild;
  const canvas = lab.querySelector('canvas');
  const output = lab.querySelector('[data-readout]');
  const partDescription = lab.querySelector('.part-description');
  const tour = lab.querySelector('.part-tour');
  const tourProgress = lab.querySelector('[data-tour-progress]');
  const tourTitle = lab.querySelector('[data-tour-title]');
  const tourDetail = lab.querySelector('[data-tour-detail]');
  const tourWatch = lab.querySelector('[data-tour-watch]');
  const cueLabel = lab.querySelector('[data-cue-label]');
  const focusLabel = lab.querySelector('[data-focus-label]');
  const focusBadge = focusLabel.closest('.stage-label');
  const cueKey = lab.querySelector('[data-cue-key]');
  const playback = lab.querySelector('[data-story-playback]');
  const timeline = playback.querySelector('progress');
  const storyReading = playback.querySelector('[data-story-reading]');
  const stageMode = lab.querySelector('[data-stage-mode]');
  const canvasLabel = canvas.getAttribute('aria-label');
  const simulation = lab.querySelector('[data-simulation]');
  const spacingControl = lab.querySelector('[data-spacing]');
  const pulse = lab.querySelector('.pulse');
  const events = new AbortController();
  const options = { signal: events.signal };
  let selected = null, frame = 0, previous = 0, redraw = true;
  let layout = null, explodedMesh = null, tourIndex = -1, assemblyCamera = null;
  let spacing = 100, storyTime = 0, storyPlaying = false;
  const overviewCamera = { yaw: .26, pitch: .28, zoom: 1.08 };
  const control = action => lab.querySelector(`[data-action="${action}"]`);
  const press = (action, value) => control(action)?.setAttribute('aria-pressed', String(value));

  function updatePanel() {
    const text = readout(id, state);
    if (output.textContent !== text) output.textContent = text;
    if (pulse) {
      const effectiveDuty = state.mode ? state.duty : 0;
      pulse.style.setProperty('--duty', `${effectiveDuty}%`);
      pulse.setAttribute('aria-label', `PWM waveform, ${effectiveDuty}% duty`);
    }
  }

  function moveServo() {
    state.angle = rad(state.actual);
    redraw = true;
  }

  function reset() {
    Object.assign(camera, layout ? overviewCamera : originalCamera);
    redraw = true;
  }

  function selectPart(part) {
    selected = part;
    const focused = Boolean(layout && part);
    focusBadge.classList.toggle('has-focus', focused);
    focusLabel.hidden = !focused;
    stageMode.hidden = focused;
    cueKey.hidden = !focused;
    for (const button of lab.querySelectorAll('[data-part]')) {
      button.setAttribute('aria-pressed', String(button.dataset.part === part));
    }
    partDescription.hidden = !part || Boolean(layout);
    const detail = parts.find(([id]) => id === part);
    focusLabel.textContent = focused ? `Focus: ${detail[2]}` : '';
    canvas.setAttribute('aria-label', focused ? `${detail[2]} highlighted. ${canvasLabel}` : canvasLabel);
    partDescription.textContent = detail?.[3] ?? '';
  }

  function showOverview(complete = false) {
    tourIndex = -1;
    storyPlaying = false;
    selectPart(null);
    stageMode.textContent = 'EXPLODED VIEW';
    tourProgress.hidden = true;
    tourTitle.textContent = complete ? 'Tour complete' : 'Explore the parts';
    tourDetail.textContent = 'Start the tour to see how the parts work together, or pick a part below to jump to its animation.';
    tourWatch.hidden = playback.hidden = cueLabel.hidden = true;
    control('tour-start').hidden = false;
    for (const action of ['tour-previous', 'tour-next', 'tour-overview', 'story-play']) control(action).hidden = true;
    reset();
  }

  function showPart(index) {
    const [part, , name, detail] = parts[index];
    tourIndex = index;
    selectPart(part);
    stageMode.textContent = 'PART TOUR';
    tourProgress.hidden = false;
    tourProgress.textContent = `Part ${index + 1} of ${parts.length}`;
    tourTitle.textContent = name;
    tourDetail.textContent = detail;
    const story = stories[id][part];
    const firstCue = storyCue(id, part, 0, storyState(id, part, 0, state));
    tourWatch.textContent = story.watch;
    cueLabel.textContent = firstCue.caption;
    cueLabel.dataset.kind = story.kind;
    cueLabel.classList.toggle('directional', Boolean(firstCue.paths || firstCue.arcs.length));
    cueLabel.hidden = playback.hidden = tourWatch.hidden = false;
    control('tour-start').hidden = true;
    for (const action of ['tour-previous', 'tour-next', 'tour-overview', 'story-play']) control(action).hidden = false;
    control('tour-previous').disabled = index === 0;
    control('tour-next').textContent = index === parts.length - 1 ? 'Finish tour' : 'Next part';
    storyTime = 0;
    storyPlaying = !reducedMotion();
    redraw = true;
  }

  function toggleExploded() {
    const open = !layout;
    if (open) {
      assemblyCamera = { ...camera };
      explodedMesh = models[id](state);
      layout = createPartLayout(id, explodedMesh, spacing / 100);
      showOverview();
    } else {
      layout = explodedMesh = null;
      tourIndex = -1;
      storyPlaying = false;
      selectPart(null);
      Object.assign(camera, assemblyCamera);
      stageMode.textContent = 'INTERACTIVE 3D';
      cueLabel.hidden = true;
      control('tour-start').hidden = false;
    }
    tour.hidden = !open;
    simulation.hidden = open;
    spacingControl.hidden = !open;
    output.closest('.instrument').hidden = open;
    control('spread').textContent = open ? 'Reassemble' : 'Explode view';
    control('spread').setAttribute('aria-expanded', String(open));
  }

  function revealModel() {
    const stage = canvas.getBoundingClientRect();
    const headerBottom = document.querySelector('.topbar').getBoundingClientRect().bottom;
    if (stage.top < headerBottom || stage.bottom > window.innerHeight) {
      lab.scrollIntoView({ block: 'start' });
    }
  }

  const actions = {
    ...bindOrbit(canvas, camera, () => { redraw = true; }, reset, events.signal),
    play: () => {
      state.running = !state.running;
      press('play', state.running);
      control('play').innerHTML = state.running ? '<span aria-hidden="true">Ⅱ</span> Pause' : '<span aria-hidden="true">▶</span> Play';
    },
    reverse: () => { state.direction *= -1; },
    step: () => { state.steps += state.direction; state.angle = rad(wrap(state.steps, 8) * 45); },
    feedback: () => { state.feedback = !state.feedback; press('feedback', state.feedback); },
    bump: () => {
      state.actual += state.actual > 135 ? -36 : 36;
      moveServo();
    },
    forward: () => setMode(1),
    backward: () => setMode(-1),
    coast: () => setMode(0),
    back: () => turnEncoder(-1),
    advance: () => turnEncoder(1),
    zero: () => { state.zero = Math.floor(state.ticks / 2); },
    power: () => { state.powered = !state.powered; press('power', state.powered); },
    spread: toggleExploded,
    'tour-start': () => {
      if (!layout) toggleExploded();
      showPart(0);
      control('tour-next').focus({ preventScroll: true });
    },
    'tour-previous': () => {
      showPart(tourIndex - 1);
      if (tourIndex === 0) control('tour-next').focus({ preventScroll: true });
    },
    'tour-next': () => {
      if (tourIndex + 1 < parts.length) showPart(tourIndex + 1);
      else {
        showOverview(true);
        control('tour-start').focus({ preventScroll: true });
      }
    },
    'tour-overview': () => {
      showOverview();
      control('tour-start').focus({ preventScroll: true });
    },
    'story-play': () => {
      if (storyTime >= storyDuration) storyTime = 0;
      storyPlaying = !storyPlaying;
    },
  };

  function turnEncoder(direction) {
    state.ticks += direction;
    state.angle = rad(wrap(state.ticks, 48) * 7.5);
    state.powered = wrap(state.ticks, 2) === 0;
  }

  function setMode(mode) {
    state.mode = mode;
    press('forward', mode === 1);
    press('backward', mode === -1);
    press('coast', mode === 0);
  }

  lab.addEventListener('click', event => {
    const target = event.target.closest('button');
    if (!target) return;
    if (target.dataset.action) actions[target.dataset.action]();
    if (target.dataset.part) {
      const part = target.dataset.part;
      if (layout) showPart(parts.findIndex(([id]) => id === part));
      else selectPart(selected === part ? null : part);
    }
    if (layout && (target.dataset.part || target.closest('.tour-controls, .story-playback') ||
      ['spread', 'tour-start'].includes(target.dataset.action))) {
      revealModel();
    }
    redraw = true;
    updatePanel();
  }, options);

  lab.addEventListener('input', event => {
    const key = event.target.dataset.input;
    if (!key) return;
    const number = Number(event.target.value);
    if (key === 'spacing') {
      spacing = number;
      layout = createPartLayout(id, explodedMesh, spacing / 100);
    } else {
      state[key] = number;
    }
    if (key === 'sector') state.angle = -rad(state.sector * 45);
    const value = lab.querySelector(`[data-value="${key}"]`);
    if (value) value.textContent = `${number}${({ target: '°', position: ' mm', sector: '' })[key] ?? '%'}`;
    redraw = true;
    updatePanel();
  }, options);

  const observer = new ResizeObserver(() => { redraw = true; });
  observer.observe(canvas);
  const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; redraw = true; });
  let visible = true;
  visibility.observe(canvas);

  function draw(time) {
    const dt = Math.min((time - (previous || time)) / 1000, .12);
    previous = time;
    if (!layout && visible && state.running && state.speed) {
      const increment = dt * state.speed / 45 * state.direction * 1.36;
      state.field += increment;
      state.angle += id === 'induction' ? increment * (1 - (.05 + state.load * .0038)) : increment;
      redraw = true;
    }
    if (!layout && id === 'servo' && state.feedback && Math.abs(state.target - state.actual) > .01) {
      state.actual = reducedMotion() ? state.target : state.actual + (state.target - state.actual) * Math.min(dt * 4.3, 1);
      moveServo();
    }
    if (!layout && id === 'bridge' && state.duty && state.mode && visible && !reducedMotion()) {
      state.angle += dt * state.duty * state.mode / 25;
      redraw = true;
    }
    if (visible && storyPlaying) {
      storyTime = Math.min(storyTime + dt, storyDuration);
      if (storyTime === storyDuration) storyPlaying = false;
      redraw = true;
    }
    if (redraw) {
      let mesh = explodedMesh, cue;
      if (tourIndex >= 0) {
        const scene = storyState(id, selected, storyTime, state);
        mesh = models[id](scene);
        cue = storyCue(id, selected, storyTime, scene);
        timeline.value = storyTime;
        const label = storyPlaying ? 'Pause animation' : storyTime === 0 ? 'Play animation' :
          storyTime >= storyDuration ? 'Replay animation' : 'Resume animation';
        const play = control('story-play');
        if (play.textContent !== label) play.textContent = label;
        const reading = ['stepper', 'servo', 'bridge', 'rotary', 'linear', 'absolute'].includes(id)
          ? readout(id, scene) : '';
        if (storyReading.textContent !== reading) storyReading.textContent = reading;
      }
      const focusOrigin = cue ? [
        focusBadge.offsetLeft + focusBadge.offsetWidth / 2, focusBadge.offsetTop + focusBadge.offsetHeight,
      ] : null;
      render(canvas, mesh ?? models[id](state), camera, selected, { layout, cue, focusOrigin });
      updatePanel();
      redraw = false;
    }
    frame = requestAnimationFrame(draw);
  }

  if (id === 'rotary') turnEncoder(0);
  if (id === 'servo' && reducedMotion()) {
    state.actual = state.target;
    moveServo();
  }
  updatePanel();
  frame = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    visibility.disconnect();
    events.abort();
  };
}
