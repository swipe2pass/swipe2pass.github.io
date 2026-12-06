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

    document.addEventListener('click', (event) => {
        const link = event.target.closest('a[data-download]');
        if (!link || event.defaultPrevented) return;

        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.target) {
            window.ym(counter, 'reachGoal', 'download_click');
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
        window.ym(counter, 'reachGoal', 'download_click', {}, follow);
    });
})();
