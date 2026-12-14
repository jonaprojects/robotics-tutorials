export function answerOptions(options, name) {
  return `<div class="answers">
    ${options.map((answer, i) => `<label class="answer"><input type="radio" name="${name}" value="${i}"><span class="answer-letter" aria-hidden="true">${'ABC'[i]}</span><span>${answer}</span></label>`).join('')}
  </div>`;
}

export function questionForm(question, id) {
  const [prompt, options] = question;
  return `<form class="question" data-question="${id}">
    <fieldset>
      <legend>${prompt}</legend>
      ${answerOptions(options, id)}
    </fieldset>
    <div class="question-actions"><button class="button-dark" type="submit" disabled>Check answer</button><p class="feedback" role="status"></p></div>
  </form>`;
}

export function bindQuestion(form, question, onCorrect = () => {}) {
  const [, , correctAnswer, explanation] = question;
  const submit = form.querySelector('button[type="submit"]');
  const feedback = form.querySelector('.feedback');
  form.addEventListener('change', () => {
    form.querySelectorAll('.answer').forEach(answer => answer.classList.remove('correct', 'incorrect'));
    submit.disabled = false;
    feedback.textContent = '';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const choice = form.querySelector('input:checked');
    if (!choice) return;
    const correct = Number(choice.value) === correctAnswer;
    choice.closest('.answer').classList.add(correct ? 'correct' : 'incorrect');
    feedback.textContent = correct ? `Correct! ${explanation}` : 'Try again. You can review the explanation above and pick another answer.';
    feedback.dataset.result = correct ? 'correct' : 'incorrect';
    submit.disabled = true;
    if (correct) onCorrect();
  });
}

export const finalQuestions = [
  ['A motor has fixed coils and a spinning permanent magnet. Which part switches the coils?', ['A split copper ring', 'The output shaft', 'The electronic driver'], 2, 'This is the brushless arrangement. Its driver switches current electronically.'],
  ['Your robot arm must return to 90° after someone nudges it. What does the system need?', ['A sensor and a controller that corrects its position', 'A larger gear by itself', 'An open-loop step count by itself'], 0, 'Position feedback tells the controller where the arm is so it can correct the error.'],
  ['A lifting robot needs more torque at its output. Which gear arrangement helps?', ['A large input gear driving a smaller output gear', 'A small input gear driving a larger output gear', 'Two equally sized gears'], 1, 'The small input gear makes more turns than the larger output gear. This trades speed for torque.'],
  ['How can an H-bridge reverse a brushed DC motor?', ['By increasing PWM duty', 'By waiting for an encoder pulse', 'By switching to the other diagonal pair'], 2, 'The other diagonal sends current across the motor in the opposite direction.'],
  ['A robot joint moves while the power is off. Which sensor can read its angle within one turn as soon as power returns?', ['A single-turn absolute rotary encoder', 'An incremental rotary encoder with no reference', 'An incremental linear encoder with no reference'], 0, 'The absolute encoder reads the disk’s position code after power returns.'],
];
