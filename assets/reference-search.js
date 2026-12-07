const form = document.querySelector('[data-reference-search]');
const input = form.querySelector('input');
const status = form.querySelector('[role="status"]');
const results = form.querySelector('ul');
let entries;
let revision = 0;

const normalize = (text) => text.toLowerCase().replaceAll('ё', 'е');

async function search(event) {
    event.preventDefault();
    const request = ++revision;
    const query = normalize(input.value.trim());
    results.replaceChildren();
    status.textContent = '';
    if (!query) return;

    try {
        entries ??= fetch(form.dataset.referenceSearch).then(async response => {
            if (!response.ok) throw new Error('Search index unavailable');
            return response.json();
        }).catch(error => {
            entries = undefined;
            throw error;
        });
        const index = await entries;
        if (request !== revision) return;
        const words = query.split(/\s+/);
        const byNumber = /^\d+(?:\.\d+)*[¹²³]?$/.test(query);
        const matches = index.filter(([number, title, , body]) => {
            if (byNumber) return number === query;
            const text = normalize(title + ' ' + body);
            return words.every(word => text.includes(word));
        });
        status.textContent = matches.length ? `Найдено: ${matches.length}. Показано: ${Math.min(matches.length, 20)}.` : 'Ничего не найдено.';
        for (const [, title, url] of matches.slice(0, 20)) {
            const item = document.createElement('li');
            const link = document.createElement('a');
            link.href = url;
            link.textContent = title;
            item.append(link);
            results.append(item);
        }
    } catch {
        if (request === revision) status.textContent = 'Поиск временно недоступен. Выберите раздел из оглавления.';
    }
}

form.hidden = false;
form.addEventListener('submit', search);
