// src/hook/useEvaluationCapture.js
// Use once on the evaluator's evaluation screen:
//   useEvaluationCapture({ taskId, answerPdfId });
// -> one capture when the evaluation starts, then one every 5 minutes while the screen is open.
// (The capture on submit is called from the submit handler itself.)
import { useEffect } from "react";
import {
  beginCaptureSession,
  captureEvaluationEvent,
  CAPTURE_INTERVAL_MS,
  SCREEN_ON_INTERVAL,
} from "services/evaluationCapture";

const useEvaluationCapture = ({ taskId, answerPdfId }) => {
  useEffect(() => {
    if (!taskId || !answerPdfId) return undefined;

    const release = beginCaptureSession();

    // A page refresh on the same booklet is not a new "start".
    const startKey = `evalCaptureStart:${taskId}:${answerPdfId}`;
    let alreadyStarted = false;
    try {
      alreadyStarted = !!sessionStorage.getItem(startKey);
      if (!alreadyStarted) sessionStorage.setItem(startKey, "1");
    } catch (e) {
      /* storage blocked - the server also ignores a duplicate start */
    }

    if (!alreadyStarted) {
      captureEvaluationEvent({
        event: "eval_start",
        taskId,
        answerPdfId,
        waitForWebcamMs: 15000,
      }).then((ok) => {
        if (!ok) {
          try {
            sessionStorage.removeItem(startKey); // allow a retry on the next open
          } catch (e) {
            /* ignore */
          }
        }
      });
    }

    const timer = setInterval(() => {
      captureEvaluationEvent({
        event: "interval",
        taskId,
        answerPdfId,
        includeScreen: SCREEN_ON_INTERVAL,
      });
    }, CAPTURE_INTERVAL_MS);

    return () => {
      clearInterval(timer);
      release();
    };
  }, [taskId, answerPdfId]);
};

export default useEvaluationCapture;
