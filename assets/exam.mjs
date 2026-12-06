import { answer, checkDeadline, startExam, startExtra } from './exam-engine.mjs';

const startForm = document.querySelector('#exam-start');
const packSelect = document.querySelector('#exam-pack');
const startButton = startForm.querySelector('button');
const error = document.querySelector('#exam-error');
const attempt = document.querySelector('#exam-attempt');
const progress = document.querySelector('#exam-progress');
const clock = document.querySelector('#exam-clock');
const questionPanel = document.querySelector('#exam-question');
const resultPanel = document.querySelector('#exam-result');
const rustoreUrl = document.querySelector('#exam').dataset.rustoreUrl;
const requestedPack = new URLSearchParams(window.location.search).get('pack');
if (Array.from(packSelect.options).some(option => option.value === requestedPack)) {
    packSelect.value = requestedPack;
}

const resultMessages = {
    'too-many-mistakes': 'В основном билете три ошибки или больше.',
    'two-in-block': 'Две ошибки в одном тематическом блоке.',
    'extra-mistake': 'Есть ошибка в дополнительном блоке.',
    'timeout': 'Время вышло.',
};

let exam;
let pack;
let timer;

function reportGoal(name) {
    document.dispatchEvent(new CustomEvent('swipe2pass:exam', { detail: name }));
}

function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
}

function updateClock() {
    if (checkDeadline(exam)) {
        renderResult();
        return false;
    }
    const seconds = Math.ceil((exam.deadline - Date.now()) / 1000);
    clock.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    return true;
}

function renderQuestion() {
    if (!updateClock()) return;
    questionPanel.replaceChildren();
    if (exam.phase === 'extra-intro') {
        const count = exam.extra.length;
        progress.textContent = 'Дополнительная часть';
        const heading = element('h2', 'Дополнительные вопросы');
        heading.tabIndex = -1;
        const button = element('button', 'Продолжить', 'exam-button');
        button.addEventListener('click', () => {
            startExtra(exam);
            renderQuestion();
        });
        questionPanel.append(heading, element('p', `Дополнительно: ${count} вопросов и ${count} минут.`), button);
        heading.focus();
        return;
    }

    const index = exam.answers.length;
    const card = exam.questions[index];
    progress.textContent = `Вопрос ${index + 1} из ${exam.questions.length}`;
    const heading = element('h2', card.text);
    heading.tabIndex = -1;
    heading.id = 'exam-current-question';
    questionPanel.append(heading);
    if (card.image) {
        const image = element('img', '', 'exam-question-image');
        image.src = card.image;
        image.alt = `Иллюстрация к вопросу ${index + 1}`;
        questionPanel.append(image);
    }

    const form = element('form');
    const options = element('fieldset', '', 'exam-options');
    options.setAttribute('aria-labelledby', heading.id);
    card.options.forEach((text, option) => {
        const label = element('label');
        const radio = element('input');
        radio.type = 'radio';
        radio.name = 'answer';
        radio.value = option;
        radio.required = true;
        label.append(radio, element('span', text));
        options.append(label);
    });
    const submit = element('button', 'Ответить', 'exam-button');
    submit.type = 'submit';
    form.append(options, submit);
    form.addEventListener('submit', event => {
        event.preventDefault();
        const choice = new FormData(form).get('answer');
        if (choice === null) return;
        answer(exam, Number(choice));
        renderQuestion();
    });
    questionPanel.append(form);
    heading.focus();
}

function renderResult() {
    clearInterval(timer);
    if (!resultPanel.hidden) return;
    attempt.hidden = true;
    resultPanel.hidden = false;
    resultPanel.replaceChildren();
    const passed = exam.result === 'passed';
    const correct = exam.answers.filter((choice, index) => choice === exam.questions[index].correct).length;
    const heading = element('h2', passed ? 'Сдано' : 'Не сдано', passed ? 'exam-passed' : '');
    heading.tabIndex = -1;
    const summary = element('p', `Правильных ответов: ${correct} из ${exam.questions.length}.`);
    const restart = element('button', 'Новая попытка', 'exam-button');
    const download = element('a', 'Скачать в RuStore', 'ticket-download');
    download.href = rustoreUrl;
    download.dataset.download = 'exam-result';
    const actions = element('div', '', 'exam-result-actions');
    actions.append(restart, download);
    restart.addEventListener('click', () => {
        resultPanel.hidden = true;
        startForm.hidden = false;
        packSelect.focus();
    });
    resultPanel.append(heading);
    if (!passed) resultPanel.append(element('p', resultMessages[exam.result]));
    resultPanel.append(summary, actions);

    const review = [];
    exam.questions.forEach((card, index) => {
        const choice = exam.answers[index];
        if (choice === card.correct) return;
        const details = element('details', '', 'answer-disclosure');
        const caption = element('summary', `Вопрос ${index + 1}. ${card.text}`);
        const explanation = element('div', '', 'answer-explanation');
        const link = element('a', `Билет ${card.ticket}, вопрос ${card.position}`);
        link.href = `/bilety/${pack}/${card.ticket}/#vopros-${card.position}`;
        explanation.append(element('p', choice === undefined ? 'Вопрос остался без ответа.' : `Ваш ответ: ${card.options[choice]}`),
            element('p', `Правильный ответ: ${card.options[card.correct]}`, 'correct-answer'),
            element('p', card.explanation), link);
        details.append(caption, explanation);
        review.push(details);
    });
    if (review.length) resultPanel.append(element('h3', 'Разбор вопросов'), ...review);
    reportGoal('exam_complete');
    if (passed) reportGoal('exam_pass');
    heading.focus();
}

startForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (startButton.disabled) return;
    startButton.disabled = true;
    startButton.textContent = 'Загрузка вопросов…';
    error.hidden = true;
    pack = packSelect.value;
    try {
        const response = await fetch(`/assets/exam-${pack}.json`);
        if (!response.ok) throw new Error('Question data unavailable');
        exam = startExam(await response.json());
        startForm.hidden = true;
        attempt.hidden = false;
        renderQuestion();
        timer = setInterval(updateClock, 250);
        reportGoal('exam_start');
    } catch {
        error.textContent = 'Не удалось загрузить вопросы. Попробуйте ещё раз.';
        error.hidden = false;
    } finally {
        startButton.disabled = false;
        startButton.textContent = 'Начать экзамен';
    }
});

startForm.hidden = false;
