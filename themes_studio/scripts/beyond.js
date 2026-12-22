const preview = document.getElementById('websitePreview');
const frame = preview.querySelector('iframe');
const source = new URL(frame.dataset.src);
const sameOrigin = source.origin === window.location.origin;

function fitPreview() {
    const width = parseFloat(getComputedStyle(frame).width);
    const scale = preview.clientWidth / width;

    frame.style.setProperty('--preview-scale', scale);
    frame.style.height = `${preview.clientHeight / scale}px`;
}

const observer = new ResizeObserver(fitPreview);
observer.observe(preview);

frame.addEventListener('load', () => {
    if (sameOrigin) {
        const doc = frame.contentDocument;

        if (!doc?.querySelector('#main')) {
            return;
        }
    }

    fitPreview();
    frame.hidden = false;
});

frame.src = source.href;