const studioCopyText = async text => {
    try {
        await navigator.clipboard.writeText(text);

        return true;
    } catch {
        const temp = document.createElement('textarea');
        temp.value = text;
        temp.style.position = 'fixed';
        temp.style.opacity = '0';
        document.body.append(temp);
        temp.select();
        const success = document.execCommand('copy');
        temp.remove();

        return success;
    }
};

document.querySelectorAll('[data-copy-command]').forEach(button => {
    const original = button.innerHTML;
    const title = button.title;
    button.addEventListener('click', async () => {
        if (!await studioCopyText(
            document.getElementById(button.dataset.copyCommand)
                .textContent,
        )) {
            return;
        }

        button.innerHTML = (
            '<svg viewBox="0 0 24 24" aria-hidden="true">'
            + '<path d="m5 12 4 4L19 6"></path></svg>'
        );
        button.classList.add('copied');
        button.title = 'Copied';
        clearTimeout(button.copyFeedbackTimer);
        button.copyFeedbackTimer = setTimeout(() => {
            button.innerHTML = original;
            button.classList.remove('copied');
            button.title = title;
        }, 1300);
    });
});
