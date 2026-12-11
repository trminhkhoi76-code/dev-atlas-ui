'use strict';

function createPageReview(canvas) {
  const open = document.querySelector('#review-open');
  const panel = document.querySelector('#review-panel');
  const closeButton = document.querySelector('#review-close');
  const details = document.querySelector('#capture-details');
  const grid = panel.parentElement;
  const narrowScreen = window.matchMedia('(max-width: 760px)');
  const status = document.querySelector('#review-status');
  const retry = document.querySelector('#review-retry');
  const reportView = document.querySelector('#review-report');
  const summary = document.querySelector('#review-summary');
  const findings = document.querySelector('#review-findings');
  const limits = document.querySelector('#review-limits');
  const limitations = document.querySelector('#review-limitations');
  const marker = document.querySelector('#review-evidence');
  const exportButton = document.querySelector('#review-export');
  const form = document.querySelector('#review-form');
  const question = document.querySelector('#review-question');
  const send = form.querySelector('button[type="submit"]');
  const answerStatus = document.querySelector('#review-answer-status');
  const conversation = document.querySelector('#review-conversation');
  let capture;
  let report;
  let reviewing = false;
  let selectedFinding;

  function close(restoreFocus = false) {
    panel.hidden = true;
    details.hidden = false;
    grid.classList.remove('review-opened');
    open.setAttribute('aria-expanded', 'false');
    if (restoreFocus) open.focus();
  }

  function hideReport() {
    report = undefined;
    reportView.hidden = true;
    exportButton.hidden = true;
    form.hidden = true;
    marker.hidden = true;
    answerStatus.textContent = '';
    conversation.replaceChildren();
    question.value = '';
  }

  function reset() {
    capture?.controller.abort();
    capture = undefined;
    reviewing = false;
    send.disabled = false;
    question.disabled = false;
    status.textContent = '';
    retry.hidden = true;
    hideReport();
    close();
  }

  function setCapture(jobId, url) {
    capture = { jobId, url, controller: new AbortController() };
  }

  async function request(current, suffix, payload) {
    const signal = AbortSignal.any([current.controller.signal, AbortSignal.timeout(55_000)]);
    let response;
    try {
      response = await fetch('/api/v1/captures/' + current.jobId + '/review' + suffix, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        redirect: 'error',
        signal
      });
    } catch {
      throw new Error(signal.aborted ? 'The review request timed out.' : 'Could not reach the review service.');
    }
    const errors = {
      404: 'AI review needs a configured vision model for this workspace.',
      409: 'This review has expired. Run a new review to continue.',
      413: 'This screenshot is too large to review.',
      429: 'The review service is busy or has reached its request limit. Try again later.',
      503: 'AI review needs a configured vision model for this workspace.'
    };
    if (!response.ok) {
      const error = new Error(errors[response.status] || 'The review could not finish. Try again.');
      error.status = response.status;
      throw error;
    }
    try {
      return await response.json();
    } catch {
      throw new Error('The review service returned an unreadable response.');
    }
  }

  function validRegion(region) {
    if (!region) return false;
    const { x, y, width, height } = region;
    return [x, y, width, height].every(Number.isFinite)
      && x >= 0 && y >= 0 && width > 0 && height > 0
      && x + width <= 1.00001 && y + height <= 1.00001;
  }

  function labeledText(label, text) {
    const paragraph = document.createElement('p');
    const strong = document.createElement('strong');
    strong.textContent = label + ' ';
    paragraph.append(strong, String(text));
    return paragraph;
  }

  function showEvidence(region, item) {
    selectedFinding?.classList.remove('has-evidence');
    selectedFinding = item;
    item.classList.add('has-evidence');
    marker.style.left = region.x * 100 + '%';
    marker.style.top = region.y * 100 + '%';
    marker.style.width = region.width * 100 + '%';
    marker.style.height = region.height * 100 + '%';
    marker.hidden = false;
    const viewport = canvas.getBoundingClientRect();
    const evidence = marker.getBoundingClientRect();
    canvas.scrollTop += evidence.top - viewport.top - Math.max(0, (canvas.clientHeight - evidence.height) / 2);
    canvas.scrollLeft += evidence.left - viewport.left - Math.max(0, (canvas.clientWidth - evidence.width) / 2);
    canvas.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (narrowScreen.matches) canvas.focus({ preventScroll: true });
  }

  function findingItem(finding) {
    const item = document.createElement('li');
    item.className = 'review-finding';
    const priority = document.createElement('p');
    priority.className = 'finding-priority';
    priority.textContent = finding.priority + ' priority';
    const title = document.createElement('h3');
    title.textContent = finding.title;
    item.append(priority, title, labeledText('Observation', finding.observation),
      labeledText('Evidence', finding.evidence), labeledText('Recommendation', finding.recommendation));
    if (validRegion(finding.region)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'evidence-button';
      button.textContent = 'Show on screenshot';
      button.addEventListener('click', () => showEvidence(finding.region, item));
      item.append(button);
    }
    return item;
  }

  function renderReport(result) {
    if (!result || typeof result.summary !== 'string' || !Array.isArray(result.findings) || !Array.isArray(result.limitations)) {
      throw new Error('The review service returned an incomplete report.');
    }
    summary.textContent = result.summary;
    findings.replaceChildren(...result.findings.map(findingItem));
    limitations.replaceChildren(...result.limitations.map(text => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));
    limits.hidden = !result.limitations.length;
    report = result;
    reportView.hidden = false;
    exportButton.hidden = false;
    form.hidden = false;
    status.textContent = '';
  }

  async function runReview() {
    if (!capture || reviewing) return;
    const current = capture;
    const scrollAtStart = window.scrollY;
    reviewing = true;
    status.textContent = 'Reviewing the captured page…';
    retry.hidden = true;
    try {
      const result = await request(current, '', {});
      if (capture === current) {
        renderReport(result);
        if (narrowScreen.matches && !panel.hidden && Math.abs(window.scrollY - scrollAtStart) < 8) {
          panel.scrollIntoView({ block: 'start' });
        }
      }
    } catch (error) {
      if (capture === current) {
        status.textContent = error.message;
        retry.hidden = error.status === 404 || error.status === 503 || error.status === 413;
      }
    } finally {
      if (capture === current) reviewing = false;
    }
  }

  open.addEventListener('click', () => {
    if (!panel.hidden) {
      close(true);
      return;
    }
    details.hidden = true;
    panel.hidden = false;
    grid.classList.add('review-opened');
    open.setAttribute('aria-expanded', 'true');
    closeButton.focus({ preventScroll: true });
    if (narrowScreen.matches) panel.scrollIntoView({ block: 'start' });
    if (!report && !status.textContent) void runReview();
  });
  closeButton.addEventListener('click', () => close(true));
  retry.addEventListener('click', () => void runReview());
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') close(true);
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!capture || !report || send.disabled) return;
    const text = question.value.trim();
    if (!text) return;
    const current = capture;
    send.disabled = true;
    question.disabled = true;
    answerStatus.textContent = 'Preparing an answer…';
    try {
      const { answer } = await request(current, '/follow-up', { question: text });
      if (capture !== current) return;
      if (typeof answer !== 'string' || !answer.trim()) throw new Error('No answer was returned.');
      const entry = document.createElement('div');
      const prompt = document.createElement('p');
      prompt.textContent = text;
      const response = document.createElement('p');
      response.textContent = answer;
      entry.append(prompt, response);
      conversation.append(entry);
      entry.scrollIntoView({ block: 'nearest' });
      question.value = '';
      answerStatus.textContent = '';
    } catch (error) {
      if (capture !== current) return;
      if (error.status === 409) {
        hideReport();
        status.textContent = error.message;
        retry.hidden = false;
      } else {
        answerStatus.textContent = error.message;
      }
    } finally {
      if (capture === current) {
        send.disabled = false;
        question.disabled = false;
      }
    }
  });

  exportButton.addEventListener('click', () => {
    if (!report || !capture) return;
    const sections = report.findings.map((finding, index) =>
      (index + 1) + '. ' + finding.title + ' (' + finding.priority + ' priority)\n'
      + 'Observation: ' + finding.observation + '\nEvidence: ' + finding.evidence
      + '\nRecommendation: ' + finding.recommendation);
    const notVerified = report.limitations.map(text => '- ' + text).join('\n');
    const text = ['Nexoridge page review', capture.url, report.summary, ...sections,
      notVerified ? 'Not verified\n' + notVerified : ''].filter(Boolean).join('\n\n');
    const blobUrl = URL.createObjectURL(new Blob([text + '\n'], { type: 'text/plain;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = new URL(capture.url).hostname.replace(/\.$/, '') + '-review.txt';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  });

  return { close, reset, setCapture };
}
