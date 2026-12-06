const blockSize = 5;
const mainMinutes = 20;
const extraMinutes = 5;
const minute = 60_000;

export function startExam(tickets, now = Date.now(), random = Math.random) {
    const ticketIndex = Math.floor(random() * tickets.length);
    const normalize = (question, ticket, position) => ({ ...question, ticket, position });
    const pool = tickets.map((ticket, index) =>
        ticket.map((question, position) => normalize(question, index + 1, position + 1)));
    return {
        phase: 'main',
        ticket: ticketIndex + 1,
        questions: pool[ticketIndex],
        pool,
        answers: [],
        deadline: now + mainMinutes * minute,
        extra: [],
        result: null,
    };
}

function finish(exam, result) {
    exam.phase = 'finished';
    exam.result = result;
}

export function checkDeadline(exam, now = Date.now()) {
    if (exam.phase !== 'finished' && now >= exam.deadline) {
        finish(exam, 'timeout');
    }
    return exam.phase === 'finished';
}

function pickExtra(exam, blocks, random) {
    const otherTickets = exam.pool.filter((_, index) => index + 1 !== exam.ticket);
    return blocks.flatMap(block => {
        const start = block * blockSize;
        const candidates = otherTickets.flatMap(ticket => ticket.slice(start, start + blockSize));
        for (let index = 0; index < blockSize; index++) {
            const swap = index + Math.floor(random() * (candidates.length - index));
            [candidates[index], candidates[swap]] = [candidates[swap], candidates[index]];
        }
        return candidates.slice(0, blockSize);
    });
}

export function answer(exam, choice, now = Date.now(), random = Math.random) {
    if (checkDeadline(exam, now) || exam.phase === 'extra-intro') return;
    const question = exam.questions[exam.answers.length];
    if (!Number.isInteger(choice) || !question || choice < 0 || choice >= question.options.length) return;
    exam.answers.push(choice);
    if (exam.answers.length < exam.questions.length) return;

    if (exam.phase === 'extra') {
        const start = exam.questions.length - exam.extra.length;
        const passed = exam.answers.slice(start).every((selected, index) =>
            selected === exam.questions[start + index].correct);
        finish(exam, passed ? 'passed' : 'extra-mistake');
        return;
    }

    const mistakes = new Map();
    exam.questions.forEach((card, index) => {
        if (exam.answers[index] === card.correct) return;
        const block = Math.floor((card.position - 1) / blockSize);
        mistakes.set(block, (mistakes.get(block) ?? 0) + 1);
    });
    if (mistakes.size === 0) {
        finish(exam, 'passed');
    } else if ([...mistakes.values()].some(count => count > 1)) {
        finish(exam, 'two-in-block');
    } else if (mistakes.size > 2) {
        finish(exam, 'too-many-mistakes');
    } else {
        exam.extra = pickExtra(exam, [...mistakes.keys()].sort((a, b) => a - b), random);
        exam.phase = 'extra-intro';
    }
}

export function startExtra(exam, now = Date.now()) {
    if (checkDeadline(exam, now) || exam.phase !== 'extra-intro') return;
    exam.questions = [...exam.questions, ...exam.extra];
    exam.deadline += extraMinutes * (exam.extra.length / blockSize) * minute;
    exam.phase = 'extra';
}
