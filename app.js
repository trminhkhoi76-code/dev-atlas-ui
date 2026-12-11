'use strict';

const modules = [
  { id: 'overview', label: 'Overview', title: 'Digital overview', description: 'Explore the Nexoridge workspace.' },
  { id: 'capture', label: 'Capture', title: 'Website capture', description: 'Capture a full-page screenshot from a public URL.' },
  { id: 'seo', label: 'SEO', title: 'Search intelligence', description: 'Technical SEO, search visibility and optimization opportunities.' },
  { id: 'engineering', label: 'Engineering', title: 'Engineering quality', description: 'Evaluate technical health, API quality and development practices.' },
  { id: 'performance', label: 'Performance', title: 'Performance', description: 'Assess speed, accessibility and reliability.' },
  { id: 'growth', label: 'Growth', title: 'Growth intelligence', description: 'Explore product improvements and competitor insights.' },
  { id: 'reports', label: 'Reports', title: 'Reports', description: 'Consolidate evidence, findings and recommendations.' }
];

const captureWorkspace = document.querySelector('#capture-workspace');
const homeTab = document.querySelector('#home-tab');
const aboutTab = document.querySelector('#about-tab');
const aboutView = document.querySelector('#about-view');
const aboutTitle = document.querySelector('#about-title');
const moduleMenu = document.querySelector('#module-menu');
const moduleView = document.querySelector('#module-view');
const moduleTitle = document.querySelector('#module-title');
const moduleDescription = document.querySelector('#module-description');
const moduleContent = document.querySelector('#module-content');

function moduleButton(module, isCard = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = module.label;
  if (isCard) {
    button.className = 'module-card';
    const description = document.createElement('p');
    description.textContent = module.description;
    button.append(description);
  }
  button.addEventListener('click', () => navigate(module.id));
  return button;
}

const menuButtons = modules.map(module => [module.id, moduleButton(module)]);
document.querySelector('#modules').append(...menuButtons.map(([, button]) => button));

function navigate(id) {
  const isCapture = id === 'capture';
  const isAbout = id === 'about';
  const isModule = !isCapture && !isAbout;
  if (!isCapture) pageReview.close();
  captureWorkspace.hidden = !isCapture;
  aboutView.hidden = !isAbout;
  moduleView.hidden = !isModule;
  moduleMenu.open = false;
  moduleMenu.classList.toggle('is-current', isModule);
  if (isCapture) homeTab.setAttribute('aria-current', 'page');
  else homeTab.removeAttribute('aria-current');
  if (isAbout) aboutTab.setAttribute('aria-current', 'page');
  else aboutTab.removeAttribute('aria-current');

  for (const [moduleId, button] of menuButtons) {
    if (isModule && moduleId === id) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }

  window.scrollTo(0, 0);
  if (isCapture) {
    homeTab.focus({ preventScroll: true });
    return;
  }
  if (isAbout) {
    aboutTitle.focus({ preventScroll: true });
    return;
  }

  const module = modules.find(item => item.id === id);
  moduleTitle.textContent = module.title;
  moduleDescription.textContent = module.description;
  if (id === 'overview') {
    const grid = document.createElement('div');
    grid.className = 'module-grid';
    grid.append(...modules.filter(item => item.id !== 'overview').map(item => moduleButton(item, true)));
    moduleContent.replaceChildren(grid);
  } else {
    const placeholder = document.createElement('p');
    placeholder.className = 'module-placeholder';
    placeholder.textContent = 'This module is in development.';
    moduleContent.replaceChildren(placeholder);
  }
  moduleTitle.focus();
}

homeTab.addEventListener('click', () => navigate('capture'));
aboutTab.addEventListener('click', () => navigate('about'));
document.addEventListener('pointerdown', event => {
  if (moduleMenu.open && !moduleMenu.contains(event.target)) moduleMenu.open = false;
});
moduleMenu.addEventListener('keydown', event => {
  if (event.key === 'Escape' && moduleMenu.open) {
    moduleMenu.open = false;
    moduleMenu.querySelector('summary').focus();
  }
});

const command = document.querySelector('#command');
const query = document.querySelector('#query');
const queryError = document.querySelector('#query-error');
const submit = document.querySelector('#capture-submit');
const submitLabel = document.querySelector('#submit-label');
const example = document.querySelector('#example');
const previewActions = document.querySelector('#preview-actions');
const previewState = document.querySelector('#preview-state');
const previewUrl = document.querySelector('#preview-url');
const feedback = document.querySelector('#feedback');
const canvas = document.querySelector('#canvas');
const captureFrame = document.querySelector('#capture-frame');
const captureImage = document.querySelector('#capture-image');
const fit = document.querySelector('#fit');
const actual = document.querySelector('#actual');
const download = document.querySelector('#download');
const videoWarning = document.querySelector('#video-warning');
const dimensions = document.querySelector('#dimensions');
const fileSize = document.querySelector('#file-size');
const pageReview = createPageReview(canvas);
let imageUrl;

function clearFieldError() {
  query.removeAttribute('aria-invalid');
  queryError.textContent = '';
}

function setZoom(actualSize) {
  const top = canvas.scrollTop / Math.max(1, canvas.scrollHeight - canvas.clientHeight);
  canvas.classList.toggle('actual-size', actualSize);
  canvas.scrollTop = top * (canvas.scrollHeight - canvas.clientHeight);
  canvas.scrollLeft = 0;
  fit.setAttribute('aria-pressed', String(!actualSize));
  actual.setAttribute('aria-pressed', String(actualSize));
}

function setPreviewState(icon, title, detail) {
  document.querySelector('#state-icon').className = 'state-icon ' + icon + '-icon';
  document.querySelector('#state-title').textContent = title;
  document.querySelector('#state-detail').textContent = detail;
  previewState.hidden = false;
}

function beginCapture(url) {
  pageReview.reset();
  if (imageUrl) URL.revokeObjectURL(imageUrl);
  imageUrl = undefined;
  captureFrame.hidden = true;
  captureImage.removeAttribute('src');
  canvas.classList.remove('has-image');
  canvas.removeAttribute('tabindex');
  setZoom(false);
  videoWarning.hidden = true;
  previewActions.hidden = true;
  download.removeAttribute('href');
  dimensions.parentElement.hidden = true;
  fileSize.parentElement.hidden = true;
  previewUrl.textContent = url;
  previewUrl.title = url;
  previewUrl.hidden = false;
  setPreviewState('pending', 'Capturing the page…', 'Scrolling the website and preparing the PNG.');
  feedback.textContent = 'Capturing website.';
  submit.disabled = true;
  example.disabled = true;
  submitLabel.textContent = 'Capturing…';
}

function formatSize(bytes) {
  return bytes >= 1024 * 1024
    ? (bytes / (1024 * 1024)).toFixed(1) + ' MiB'
    : Math.max(1, Math.round(bytes / 1024)) + ' KiB';
}

async function showCapture(url, { jobId, blob, videoTimedOut }) {
  imageUrl = URL.createObjectURL(blob);
  captureImage.src = imageUrl;
  try {
    await captureImage.decode();
  } catch {
    URL.revokeObjectURL(imageUrl);
    imageUrl = undefined;
    captureImage.removeAttribute('src');
    throw new Error('The screenshot could not be displayed. Try capturing the page again.');
  }

  const hostname = new URL(url).hostname.replace(/\.$/, '');
  captureImage.alt = 'Full-page screenshot of ' + hostname;
  dimensions.textContent = captureImage.naturalWidth + ' × ' + captureImage.naturalHeight + ' px';
  fileSize.textContent = formatSize(blob.size);
  dimensions.parentElement.hidden = false;
  fileSize.parentElement.hidden = false;
  download.href = imageUrl;
  download.download = hostname + '-capture.png';
  previewState.hidden = true;
  canvas.classList.add('has-image');
  canvas.tabIndex = 0;
  captureFrame.hidden = false;
  canvas.scrollTop = 0;
  previewActions.hidden = false;
  pageReview.setCapture(jobId, url);
  videoWarning.textContent = videoTimedOut ? 'A video frame did not load before the time limit.' : '';
  videoWarning.hidden = !videoTimedOut;
  feedback.textContent = videoTimedOut ? 'Screenshot ready. ' + videoWarning.textContent : 'Screenshot ready.';
}

fit.addEventListener('click', () => setZoom(false));
actual.addEventListener('click', () => setZoom(true));
query.addEventListener('input', clearFieldError);
example.addEventListener('click', () => {
  query.value = 'https://example.org';
  clearFieldError();
  query.focus();
});

command.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;

  let url;
  try {
    url = normalizeCaptureUrl(query.value);
  } catch (error) {
    query.setAttribute('aria-invalid', 'true');
    queryError.textContent = error.message;
    query.focus();
    return;
  }

  clearFieldError();
  beginCapture(url);
  try {
    await showCapture(url, await captureScreenshot(url));
  } catch (error) {
    setPreviewState('error', 'Capture could not finish', error.message);
    feedback.textContent = error.message;
  } finally {
    submit.disabled = false;
    example.disabled = false;
    submitLabel.textContent = 'Capture page';
  }
});
