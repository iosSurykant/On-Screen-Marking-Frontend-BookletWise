// src/services/evaluationCapture.js
// Takes the evaluator's webcam photo + a screenshot of the evaluation screen and
// sends both to the server in ONE request, tagged with what just happened:
//   eval_start  - evaluation screen opened
//   interval    - every 5 minutes while the evaluation screen stays open
//   submit      - booklet / question submitted
// The server finds the subject from the task, so images land in the right subject folder.
import html2canvas from "html2canvas";
import axios from "axios";

export const CAPTURE_INTERVAL_MS = 5 * 60 * 1000;
export const SCREEN_ON_INTERVAL = true; // set false to take only the webcam photo every 5 min

const MAX_SCREEN_WIDTH = 1280;
const JPEG_QUALITY = 0.6;
const SCREEN_TIMEOUT_MS = 8000;
const UPLOAD_TIMEOUT_MS = 10000;

// While an evaluation screen is open, the old blind webcam timer in <WebcamCapture /> stays quiet.
let activeSessions = 0;
export const isEvaluationCaptureActive = () => activeSessions > 0;
export const beginCaptureSession = () => {
  activeSessions += 1;
  let released = false;
  return () => {
    if (!released) {
      released = true;
      activeSessions -= 1;
    }
  };
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nextFrame = () =>
  new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const withTimeout = (promise, ms) =>
  Promise.race([promise, sleep(ms).then(() => null)]);

// The camera needs a moment after the page opens (permission prompt, warm-up).
const grabWebcam = async (waitMs = 0) => {
  const deadline = Date.now() + waitMs;
  for (;;) {
    try {
      const frame = window.webcamRef?.current?.getScreenshot?.();
      if (frame) return frame;
    } catch (e) {
      /* camera not ready */
    }
    if (Date.now() >= deadline) return null;
    await sleep(500);
  }
};

const grabScreen = async () => {
  try {
    await nextFrame(); // let pending React updates (closing modals) reach the DOM
    const canvas = await html2canvas(document.body, {
      scale: 1,
      useCORS: true,
      logging: false,
      scrollY: -window.scrollY,
    });
    let out = canvas;
    if (canvas.width > MAX_SCREEN_WIDTH) {
      out = document.createElement("canvas");
      out.width = MAX_SCREEN_WIDTH;
      out.height = Math.round((canvas.height * MAX_SCREEN_WIDTH) / canvas.width);
      out.getContext("2d").drawImage(canvas, 0, 0, out.width, out.height);
    }
    return out.toDataURL("image/jpeg", JPEG_QUALITY);
  } catch (e) {
    console.warn("Screen capture failed:", e);
    return null;
  }
};

/**
 * Never throws and never blocks the evaluator for long (hard time limits inside).
 * Returns true when the server accepted the capture.
 */
export const captureEvaluationEvent = async ({
  event,
  taskId,
  answerPdfId,
  includeScreen = true,
  waitForWebcamMs = 0,
}) => {
  try {
    const token = localStorage.getItem("token");
    if (!token || !taskId) return false;

    const [webcam, screen] = await Promise.all([
      grabWebcam(waitForWebcamMs),
      includeScreen ? withTimeout(grabScreen(), SCREEN_TIMEOUT_MS) : null,
    ]);
    if (!webcam && !screen) return false;

    await axios.post(
      `${process.env.REACT_APP_API_URL}/api/captures`,
      { event, taskId, answerPdfId: answerPdfId || null, webcam, screen },
      {
        headers: { Authorization: `Bearer ${token}` },
        timeout: UPLOAD_TIMEOUT_MS,
      }
    );
    return true;
  } catch (e) {
    console.warn(`Evaluation capture (${event}) failed:`, e?.message || e);
    return false;
  }
};
