(() => {
    const button = document.getElementById('studiosButton');
    const menu = document.getElementById('studioDropdown');

    const toggle = open => {
        menu.hidden = !open;
        button.setAttribute('aria-expanded', String(open));
    };

    button.addEventListener('click', () => toggle(menu.hidden));
    document.addEventListener('pointerdown', event => {
        if (!event.target.closest('.studios')) toggle(false);
    });

    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !menu.hidden) {
            toggle(false);
            button.focus();
        }
    });
})();
