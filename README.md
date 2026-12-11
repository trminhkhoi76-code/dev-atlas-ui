# Nexoridge UI

Nexoridge is the frontend workspace for DevAtlas. Enter a public website URL and choose **Capture** to preview and download a PNG. If the capture service times out while waiting for a video frame, the screenshot includes a warning in the workspace.

## Run locally
Open `index.html` in a modern browser, or run `python -m http.server 8000` from this directory and visit `http://localhost:8000` for a static preview. Live captures require the DevAtlas API on the same origin. The Visual module includes an illustrative screenshot and annotations before the first capture.

## Deploy with DevAtlas

Copy `index.html`, `app.js`, `capture.js`, `styles.css`, `brand.css`, and `assets/` into the DevAtlas backend's static resources at `static/nexoridge/` before packaging the backend JAR. Open `/nexoridge/index.html` on the DevAtlas host. The workspace submits and polls captures using `/api/v1/captures`.

See the [brand guidelines](docs/brand.md) for visual conventions.
