'use strict';

function normalizeCaptureUrl(input) {
  const value = input.trim();
  const invalidUrl = 'Enter a public website URL, such as example.com.';
  let url;
  try {
    url = new URL(/^[a-z][a-z\d+.-]*:/i.test(value) ? value : `https://${value}`);
  } catch {
    throw new Error(invalidUrl);
  }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port
      || !/^[a-z0-9-]+(?:\.[a-z0-9-]+)+\.?$/i.test(url.hostname)
      || /\.(?:\d+|localhost|local|internal|home\.arpa)\.?$/i.test(url.hostname)
      || url.href.length > 2048) {
    throw new Error(invalidUrl);
  }
  return url.href;
}

async function captureScreenshot(url) {
  if (!['http:', 'https:'].includes(location.protocol)) {
    throw new Error('Open this workspace through DevAtlas to capture a website.');
  }

  const endpoint = '/api/v1/captures';
  const signal = AbortSignal.timeout(120_000);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({url}),
      signal
    });
    if (response.status === 400) throw new Error('Enter a public website URL.');
    if (response.status === 429) throw new Error('Capture is busy. Try again shortly.');
    if (response.status !== 202) throw new Error('The Capture service is unavailable. Try again later.');

    const {jobId} = await response.json();
    if (typeof jobId !== 'string' || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(jobId)) {
      throw new Error('The Capture service returned an invalid job. Try again.');
    }

    for (;;) {
      await new Promise(resolve => setTimeout(resolve, 3000));
      const image = await fetch(`${endpoint}/${jobId}/image`, {cache: 'no-store', signal});
      if (image.status === 204) continue;
      if (image.status === 422) throw new Error('This website could not be captured. Check the URL or try another website.');
      if (image.status !== 200 || image.headers.get('Content-Type') !== 'image/png') {
        throw new Error('The screenshot could not be retrieved. Try again.');
      }
      return {
        jobId,
        blob: await image.blob(),
        videoTimedOut: image.headers.get('X-Capture-Video-Status') === 'timeout'
      };
    }
  } catch (error) {
    if (signal.aborted) throw new Error('Capture is taking too long. Try again in a moment.');
    if (error instanceof TypeError || error instanceof SyntaxError) {
      throw new Error('The Capture service is unavailable. Try again later.');
    }
    throw error;
  }
}
