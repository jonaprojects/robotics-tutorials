import { render } from './geometry.js';
import { defaultModelState, models } from './models.js';
import { bindOrbit, cameraControls } from './orbit.js';
import { createPartLayout } from './part-views.js';
import { practiceContent } from './practice-content.js';
import { answerOptions } from './quiz.js';

function shuffle(items) {
  const ordered = [...items];
  for (let i = ordered.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
  }
  return ordered;
}

const prompts = [
  { key: 'name', label: 'What is this part?', feedback: 'Name' },
  { key: 'job', label: 'What does it do?', feedback: 'Job' },
];

function practiceTemplate() {
  return `<section class="quiz-card part-practice" aria-labelledby="practice-title">
    <h2 id="practice-title" tabindex="-1">Part practice</h2>
    <p class="practice-intro">Look for the outlined part. Choose its name and what it does.</p>
    <div class="practice-grid" data-practice-round>
      <div class="practice-visual">
        <div class="stage practice-stage">
          <div class="stage-label has-focus"><span data-practice-count></span></div>
          <canvas tabindex="0" aria-label="3D identification exercise. One part is outlined. Arrow keys orbit, plus and minus zoom, and Home resets the view." aria-describedby="practice-orbit-help practice-clue"></canvas>
          ${cameraControls('practice-orbit-help')}
        </div>
        <details class="practice-hint">
          <summary>Visual clue</summary>
          <p id="practice-clue"></p>
        </details>
      </div>
      <form class="question practice-questions">
        <div data-practice-options></div>
        <div class="question-actions">
          <button class="button-dark" type="submit" disabled>Check answers</button>
          <button class="button-dark" type="button" data-practice-next hidden>Next part</button>
        </div>
        <p class="practice-explanation" role="status"></p>
      </form>
    </div>
    <div class="practice-complete" tabindex="-1" hidden>
      <p></p>
      <button class="button-dark" type="button" data-practice-restart>Practice again</button>
    </div>
  </section>`;
}

export function mountPartPractice(host, lesson) {
  const { id, parts } = lesson;
  const choices = parts.map(([part, , name, explanation]) => {
    const [job, clue] = practiceContent[id][part];
    return { part, name, job, clue, explanation };
  });
  const mesh = models[id](defaultModelState(id));
  const layout = createPartLayout(id, mesh, 1.25);
  const home = { yaw: .26, pitch: .26, zoom: 1.06 };
  const camera = { ...home };
  const events = new AbortController();
  const options = { signal: events.signal };
  host.innerHTML = practiceTemplate();
  const root = host.firstElementChild;
  const title = root.querySelector('h2');
  const canvas = root.querySelector('canvas');
  const form = root.querySelector('form');
  const roundPanel = root.querySelector('[data-practice-round]');
  const counter = root.querySelector('[data-practice-count]');
  const hint = root.querySelector('details');
  const clue = hint.querySelector('p');
  const inputs = form.querySelector('[data-practice-options]');
  const check = form.querySelector('[type="submit"]');
  const next = form.querySelector('[data-practice-next]');
  const explanation = form.querySelector('.practice-explanation');
  const complete = root.querySelector('.practice-complete');
  let order = shuffle(choices), index = 0;
  let active = order[index];
  let optionsByKey, solved = false;

  function draw() {
    if (!roundPanel.hidden) render(canvas, mesh, camera, active.part, { layout, outline: true });
  }

  function resetCamera() {
    Object.assign(camera, home);
    draw();
  }

  const cameraActions = bindOrbit(canvas, camera, draw, resetCamera, events.signal);
  const resize = new ResizeObserver(draw);
  resize.observe(canvas);

  function showRound() {
    active = order[index];
    solved = false;
    const nextOptions = () => shuffle([active, ...shuffle(choices.filter(item => item !== active)).slice(0, 2)]);
    optionsByKey = { name: nextOptions(), job: nextOptions() };
    counter.textContent = `Part ${index + 1} of ${order.length}`;
    hint.open = false;
    clue.textContent = active.clue;
    inputs.innerHTML = prompts.map(({ key, label }) => `<fieldset data-practice-kind="${key}">
      <legend>${label}</legend>
      ${answerOptions(optionsByKey[key].map(item => item[key]), `practice-${key}`)}
      <p class="feedback" role="status"></p>
    </fieldset>`).join('');
    check.hidden = false;
    check.disabled = true;
    next.hidden = true;
    next.textContent = index === order.length - 1 ? 'Finish practice' : 'Next part';
    explanation.textContent = '';
    roundPanel.hidden = false;
    complete.hidden = true;
    resetCamera();
  }

  const selected = key => form.querySelector(`input[name="practice-${key}"]:checked`);

  form.addEventListener('change', event => {
    const field = event.target.closest('fieldset');
    if (!field || solved) return;
    field.querySelectorAll('.answer').forEach(answer => answer.classList.remove('correct', 'incorrect'));
    field.querySelector('.feedback').textContent = '';
    check.disabled = !prompts.every(({ key }) => selected(key));
  }, options);

  form.addEventListener('submit', event => {
    event.preventDefault();
    if (solved || !prompts.every(({ key }) => selected(key))) return;
    solved = true;
    for (const { key, feedback: kind } of prompts) {
      const input = selected(key);
      const correct = optionsByKey[key][Number(input.value)] === active;
      solved &&= correct;
      input.closest('.answer').classList.add(correct ? 'correct' : 'incorrect');
      const feedback = input.closest('fieldset').querySelector('.feedback');
      feedback.dataset.result = correct ? 'correct' : 'incorrect';
      feedback.textContent = correct ? `${kind} correct.` : `${kind}: try another option.`;
    }
    check.disabled = true;
    if (solved) {
      for (const field of inputs.querySelectorAll('fieldset')) field.disabled = true;
      explanation.textContent = active.explanation;
      check.hidden = true;
      next.hidden = false;
      next.focus();
    }
  }, options);

  function revealRound() {
    title.focus({ preventScroll: true });
    root.scrollIntoView({ block: 'start' });
  }

  next.addEventListener('click', () => {
    if (!solved) return;
    index++;
    if (index < order.length) {
      showRound();
      revealRound();
      return;
    }
    roundPanel.hidden = true;
    complete.hidden = false;
    complete.querySelector('p').textContent = `You named all ${order.length} parts and matched each one to its job.`;
    complete.focus();
  }, options);

  root.querySelector('[data-practice-restart]').addEventListener('click', () => {
    order = shuffle(choices);
    index = 0;
    showRound();
    revealRound();
  }, options);

  root.querySelector('.camera-tools').addEventListener('click', event => {
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action) cameraActions[action]();
  }, options);

  showRound();
  return () => {
    events.abort();
    resize.disconnect();
  };
}
