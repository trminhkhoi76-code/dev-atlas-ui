# Nexoridge UI

Nexoridge is the frontend workspace for DevAtlas. Enter a public website URL and choose **Capture page** to preview and download a full-page PNG. Use **Fit** to view it at the width of the preview or **100%** to inspect the original pixels. The preview shows the actual image dimensions and file size. A video frame timeout appears above the result.

## Run locally
Open `index.html` in a modern browser, or run `python -m http.server 8000` from this directory and visit `http://localhost:8000` for a static preview. Live captures require the DevAtlas API on the same origin.

## Deploy with DevAtlas

Copy `index.html`, `app.js`, `capture.js`, `review.js`, `styles.css`, `brand.css`, `review.css`, and `assets/` into the DevAtlas backend's static resources at `static/nexoridge/` before packaging the backend JAR. Open `/nexoridge/index.html` on the DevAtlas host. The workspace submits and polls captures using `/api/v1/captures`.

With a completed capture, **Review with AI** opens the review beside the screenshot on desktop and below it on mobile. The review scrolls with the page. Use **Show on screenshot** to inspect a finding's evidence and **Export report** to save a text report. The backend must have a vision model configured to run a review or answer follow-up questions.

See the [brand guidelines](docs/brand.md) for visual conventions.
