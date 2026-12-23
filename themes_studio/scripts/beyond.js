const preview = document.getElementById('websitePreview');
const frame = preview.querySelector('iframe');
const websiteStatus = preview.querySelector('[role="status"]');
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
            frame.hidden = true;
            websiteStatus.hidden = false;
            websiteStatus.textContent =
                'Website preview unavailable. Use Open website.';
            return;
        }
    }

    fitPreview();
    frame.hidden = false;
    websiteStatus.hidden = true;
});

frame.src = source.href;

const pdfFrame = document.querySelector('#pdfPreview iframe');
const pdfStatus = document.querySelector('#pdfPreview [role="status"]');

async function loadPdfPreview() {
    if (navigator.pdfViewerEnabled === false) {
        pdfStatus.textContent = 'PDF preview unavailable. Use Open PDF.';
        return;
    }

    try {
        const response = await fetch(pdfFrame.dataset.src);

        if (!response.ok) {
            throw new Error(`PDF request failed: ${response.status}`);
        }

        const pdf = new Blob(
            [await response.arrayBuffer()],
            { type: 'application/pdf' },
        );
        const url = URL.createObjectURL(pdf);

        pdfFrame.src = `${url}#view=FitH&toolbar=0&navpanes=0`;
        pdfFrame.hidden = false;
        pdfStatus.hidden = true;

        window.addEventListener('pagehide', event => {
            if (!event.persisted) {
                URL.revokeObjectURL(url);
            }
        });
    } catch (error) {
        console.warn('CVRender preview unavailable', error);
        pdfStatus.textContent = 'PDF preview unavailable. Use Open PDF.';
    }
}

loadPdfPreview();
