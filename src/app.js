import { groups, lessons, references } from './lessons.js';
import { mountLab } from './lab.js';
import { mountPartPractice } from './part-practice.js';
import { questionForm, bindQuestion, finalQuestions } from './quiz.js';

const storageKey = 'rotor-lab-progress-v1';
const validIds = new Set(lessons.map(lesson => lesson.id));
const nav = document.querySelector('#syllabus');
const main = document.querySelector('main');
const progress = document.querySelector('#progress');
const progressLabel = document.querySelector('#progress-label');
const menu = document.querySelector('.mobile-nav');
let disposeLesson = () => {};

function restoreProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    return new Set(Array.isArray(saved) ? saved.filter(id => validIds.has(id)) : []);
  } catch {
    return new Set();
  }
}

const completed = restoreProgress();

function setProgress(id) {
  completed.add(id);
  try {
    localStorage.setItem(storageKey, JSON.stringify([...completed]));
  } catch {
    // The in-memory progress still works if persistent storage is unavailable.
  }
  refreshProgress();
}

function refreshProgress() {
  progress.max = lessons.length;
  progress.value = completed.size;
  progressLabel.textContent = `${completed.size} / ${lessons.length} complete`;
  for (const link of nav.querySelectorAll('[data-lesson]')) {
    const done = completed.has(link.dataset.lesson);
    link.querySelector('.nav-check').hidden = !done;
    link.querySelector('.nav-status').textContent = done ? ' (complete)' : '';
  }
}

function buildNav() {
  nav.innerHTML = `<p class="nav-title">COURSE CONTENTS</p>
    ${groups.map(({ title, icon, ids }) => `<section class="nav-group" aria-label="${title}">
      <h2><span aria-hidden="true">${icon}</span>${title}</h2>
      ${ids.map(id => {
        const lesson = lessons.find(item => item.id === id);
        return `<a href="#${id}" data-lesson="${id}">${lesson.nav}<span class="nav-check" aria-hidden="true" hidden>✓</span><span class="sr-only nav-status"></span></a>`;
      }).join('')}
    </section>`).join('')}
    <a class="challenge-link" href="#challenge" data-page="challenge"><span aria-hidden="true">◇</span> Final challenge</a>`;
}

function footer() {
  return `<footer class="footer">
    <span>ROTOR<span class="brand-accent">LAB</span></span>
    <details><summary>Lesson references</summary>
      <p>The lecture figures informed the brushed motor cutaway and the optical encoder examples. The 3D models are simplified teaching diagrams.</p>
      <ul>${references.map(([title, url]) => `<li><a href="${url}" target="_blank" rel="noopener noreferrer">${title}</a></li>`).join('')}</ul>
    </details>
  </footer>`;
}

function lessonPage(lesson, index) {
  const previous = lessons[index - 1], next = lessons[index + 1];
  return `<header class="lesson-header">
      <div class="eyebrow"><span class="lesson-tag">LESSON ${String(index + 1).padStart(2, '0')}</span><span class="divider"></span>${lesson.category}</div>
      <h1>${lesson.title}<span>.</span></h1>
      <p>${lesson.intro}</p>
    </header>
    <div class="lesson-grid">
      <div id="lab-host"></div>
      <section class="lesson-notes" aria-labelledby="idea-heading">
        <div class="notes-content">
          <div class="eyebrow notes-label"><span aria-hidden="true">✳</span> THE BIG IDEA</div>
          <h2 id="idea-heading">${lesson.idea}</h2>
          <p>${lesson.summary}</p>
          <ol>${lesson.steps.map(([heading, detail]) => `<li><strong>${heading}</strong> ${detail}</li>`).join('')}</ol>
        </div>
      </section>
    </div>
    <aside class="try"><span aria-hidden="true">↳</span><div><strong>Try it</strong><p>${lesson.try}</p></div></aside>
    <section class="quiz-card" aria-labelledby="quiz-heading">
      <div class="eyebrow"><span class="quiz-mark" aria-hidden="true">?</span> KNOWLEDGE CHECK</div>
      <h2 id="quiz-heading">Quick check</h2>
      ${questionForm(lesson.question, lesson.id)}
    </section>
    <div id="practice-host"></div>
    <nav class="lesson-navigation" aria-label="Adjacent lessons">
      ${previous ? `<a href="#${previous.id}"><small>Previous lesson</small>${previous.nav}</a>` : '<span></span>'}
      <a class="next-link" href="#${next?.id ?? 'challenge'}"><small>${next ? 'Next lesson' : 'Course review'}</small>${next?.nav ?? 'Final challenge'}</a>
    </nav>
    ${footer()}`;
}

function challengePage() {
  return `<header class="lesson-header">
    <div class="eyebrow"><span class="lesson-tag">COURSE REVIEW</span></div>
    <h1>Final challenge<span>.</span></h1>
    <p>Put your motor, gear, driver, and encoder knowledge together.</p>
    </header>
    <section class="challenge-score" aria-label="Challenge score">
      <strong data-score role="status">0 / ${finalQuestions.length} correct</strong>
      <span>You can retry any question.</span>
    </section>
    ${finalQuestions.map((question, i) => `<section class="quiz-card challenge-question" aria-label="Question ${i + 1}">${questionForm(question, `final-${i}`)}</section>`).join('')}
    <nav class="lesson-navigation" aria-label="Course navigation">
      <a href="#absolute"><small>Previous lesson</small>Absolute rotary</a>
      <a class="next-link" href="#brushed"><small>Review from the start</small>Brushed DC motor</a>
    </nav>
    ${footer()}`;
}

function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}

function route(moveFocus = false) {
  const slug = location.hash.slice(1);
  const index = Math.max(0, lessons.findIndex(lesson => lesson.id === slug));
  const lesson = lessons[index];
  const challenge = slug === 'challenge';
  const current = challenge ? 'challenge' : lesson.id;
  disposeLesson();
  disposeLesson = () => {};
  for (const link of nav.querySelectorAll('a')) {
    if ((link.dataset.lesson ?? link.dataset.page) === current) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  toggleMenu(false);
  if (challenge) {
    main.innerHTML = challengePage();
    const solved = new Set();
    main.querySelectorAll('form').forEach((form, i) => bindQuestion(form, finalQuestions[i], () => {
      solved.add(i);
      main.querySelector('[data-score]').textContent = solved.size === finalQuestions.length
        ? `${solved.size} / ${finalQuestions.length} correct · Challenge complete`
        : `${solved.size} / ${finalQuestions.length} correct`;
    }));
  } else {
    main.innerHTML = lessonPage(lesson, index);
    const disposeLab = mountLab(main.querySelector('#lab-host'), lesson);
    const disposePractice = mountPartPractice(main.querySelector('#practice-host'), lesson);
    disposeLesson = () => { disposeLab(); disposePractice(); };
    bindQuestion(main.querySelector('form'), lesson.question, () => setProgress(current));
  }
  document.title = `${challenge ? 'Final challenge' : lesson.title} · Rotor Lab`;
  if (moveFocus) {
    window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
}

document.querySelector('.skip').addEventListener('click', event => {
  event.preventDefault();
  main.focus();
});
menu.addEventListener('click', () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (link?.getAttribute('aria-current') === 'page') {
    event.preventDefault();
    toggleMenu(false);
    main.focus();
  }
});
window.addEventListener('hashchange', () => route(true));
buildNav();
refreshProgress();
route();
