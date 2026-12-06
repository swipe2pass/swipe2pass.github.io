(() => {
    const counter = Number(document.currentScript.dataset.counter);
    window.ym = window.ym || function () {
        (window.ym.a ||= []).push(arguments);
    };
    window.ym.l = Date.now();

    const script = document.createElement('script');
    script.src = `https://mc.yandex.ru/metrika/tag.js?id=${counter}`;
    script.async = true;
    document.head.append(script);
    window.ym(counter, 'init', { webvisor: false, clickmap: false, trackLinks: false });

    document.addEventListener('swipe2pass:exam', (event) => {
        window.ym(counter, 'reachGoal', event.detail);
    });

    document.addEventListener('click', (event) => {
        const link = event.target.closest('a[data-download], a[data-ticket-exam]');
        if (!link || event.defaultPrevented) return;

        const goal = link.hasAttribute('data-ticket-exam') ? 'ticket_exam_click' : 'download_click';
        if (link.dataset.download === 'exam-result') {
            window.ym(counter, 'reachGoal', 'exam_download_click');
        }

        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.target) {
            window.ym(counter, 'reachGoal', goal);
            return;
        }

        event.preventDefault();
        let followed = false;
        const follow = () => {
            if (followed) return;
            followed = true;
            clearTimeout(timeout);
            window.location.assign(link.href);
        };
        const timeout = setTimeout(follow, 250);
        window.ym(counter, 'reachGoal', goal, {}, follow);
    });
})();
