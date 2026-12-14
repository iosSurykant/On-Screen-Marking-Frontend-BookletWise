import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { resolveAndGetTaskById } from "../Helper/Evaluator/EvalRoute";
import { IoIosArrowDown } from "react-icons/io";
import { FiZoomIn, FiZoomOut } from "react-icons/fi";
import { BiCommentAdd } from "react-icons/bi";
import { toast } from "react-toastify";
import Tooltip from "@mui/material/Tooltip";
import { LuPencilLine } from "react-icons/lu";
import { GrUndo, GrRedo } from "react-icons/gr";
import { FiRotateCw, FiRotateCcw } from "react-icons/fi";
import { FiSearch } from "react-icons/fi";
import { SketchPicker } from "react-color";
import { FiMaximize, FiMinimize } from "react-icons/fi";
import Slider from "@mui/material/Slider";

const AI_URL = "https://cp600m4v-8000.inc1.devtunnels.ms/ai";
const AI_STATUS_URL =
  "https://cp600m4v-8001.inc1.devtunnels.ms/ai/bookletAiStatus";
const POLL_INTERVAL_MS = 10000;

const Tools = ({
  scalePercent,
  handleZoomMenu,
  isZoomMenuOpen,
  ZoomModal,
  zoomIn,
  zoomOut,
  isDrawing,
  setIsDrawing,
  iconModal,
  setIconModal,
  setShowLens,
  currentIcon,
  IconModal,
  setSelectedColor,
  setCurrentStrokeWidth,
  setToolMode,
  setOpacity,
  toolMode,
  currentStrokeWidth,
  comments,
  setRotation,
  setcomments,
  lensSize,
  setLensSize,
  taskId,
  setAiResult,
}) => {
  const [pencilIconModal, setShowPencilIconModal] = useState(false);
  const [color, setColor] = useState("#fff");
  const [strokeValue, setStrokeValue] = useState(20);
  const [magnifier, setMagnifier] = useState(false);
  const [tempColor, setTempColor] = useState("#ff0000");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [tempStroke, setTempStroke] = useState(10);
  const [showAI, setShowAI] = useState(false);
  const [selectedQuestion, setSelectedQuestion] = useState("");
  const [tempOpacity, setTempOpacity] = useState(1);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [aiPhase, setAiPhase] = useState("idle");
  const aiPayloadRef = useRef(null);
  const pollIntervalRef = useRef(null);

  const handleChangeComplete = (newColor) => {
    setTempColor(newColor.hex);
    setColor(newColor.hex); // just for preview in picker
  };

  const stopPolling = () => {
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
  };

  // Reset the AI flow whenever the task changes, and always clean up on unmount
  useEffect(() => {
    stopPolling();
    setAiPhase("idle");
    aiPayloadRef.current = null;
    return () => stopPolling();
  }, [taskId]);

  const getAuthHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  });

  const callGradingApi = async (questionsList) => {
    const response = await axios.post(
      `${AI_URL}/grading`,
      { ...aiPayloadRef.current, questions_list: questionsList },
      { headers: getAuthHeaders() }
    );
    return response.data;
  };

  const checkAIStatusApi = async () => {
    const response = await axios.post(
      AI_STATUS_URL,
      { answer_booklet_id: aiPayloadRef.current?.answer_booklet_id },
      { headers: getAuthHeaders() }
    );
    return response.data;
  };

  // Status endpoint returns { ai_processing_status: "Completed" | "Processing" | "Failed" ... }
  const isJobComplete = (data) =>
    (data?.ai_processing_status || "").toLowerCase() === "completed";
  const isJobFailed = (data) =>
    ["failed", "error"].includes(
      (data?.ai_processing_status || "").toLowerCase()
    );

  // Called every 10s while the job is running. This endpoint only reports status,
  // not the actual grading result - so it just unlocks the UI, nothing more.
  const pollAIStatus = async () => {
    try {
      const data = await checkAIStatusApi();

      if (isJobComplete(data)) {
        stopPolling();
        setAiPhase("completed");
        toast.success(
          "AI processing completed — you can now evaluate specific questions"
        );
      } else if (isJobFailed(data)) {
        stopPolling();
        setAiPhase("idle");
        toast.error("AI Evaluation Failed");
      }
      // otherwise still processing - keep the interval running
    } catch (error) {
      // A single failed poll shouldn't kill the flow - just log and try again in 10s
      console.error("AI poll error:", error);
    }
  };

  const startPolling = () => {
    if (!pollIntervalRef.current) {
      pollIntervalRef.current = setInterval(pollAIStatus, POLL_INTERVAL_MS);
    }
  };

  // First run: kicks off the (slow) job against the whole answer booklet, then
  // switches straight to polling the status endpoint until it's done.
  const startAIProcess = async () => {
    try {
      setAiPhase("starting");
      const taskData = await resolveAndGetTaskById(taskId);

      aiPayloadRef.current = {
        question_answer_document_id: taskData.courseSchemaRelation._id,
        answer_booklet_id: taskData.answerPdfDetails._id,
        questions_list: [],
      };

      await callGradingApi([]);
      setAiPhase("polling");
      startPolling();
    } catch (error) {
      console.error(error);
      toast.error("Failed to start AI Evaluation");
      setAiPhase("idle");
    }
  };

  // Subsequent runs once the first pass is complete - targets specific questions
  // and returns the actual grading result.
  const handleAIEvaluation = async () => {
    if (!aiPayloadRef.current?.answer_booklet_id) {
      // Guards against a stale "completed" phase with no underlying job reference
      toast.error(
        "AI process not started for this task. Please start it again."
      );
      setAiPhase("idle");
      return;
    }

    const questionsList = selectedQuestion
      .split(",")
      .map((q) => q.trim())
      .filter(Boolean);

    if (questionsList.length === 0) {
      toast.error("Enter at least one question number (e.g. 1.B or 1.B,2,3.A)");
      return;
    }

    try {
      setAiPhase("starting");
      const data = await callGradingApi(questionsList);
      setAiResult(data);
      setAiPhase("completed");
      setSelectedQuestion(""); // clear so the next reopen starts fresh
      toast.success("AI Evaluation Completed");
    } catch (error) {
      console.error(error);
      toast.error("AI Evaluation Failed");
      setAiPhase("completed"); // fall back so they can retry without restarting the whole flow
    }
  };

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch (error) {
      console.log("Fullscreen Error:", error);
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const handleSliderChange = (event, newValue) => {
    setTempStroke(newValue);
    setStrokeValue(newValue); // just for label display
  };

  const isAiBusy = aiPhase === "starting" || aiPhase === "polling";

  const openAIModal = async () => {
    setShowAI(true);
    setCheckingStatus(true);

    try {
      const taskData = await resolveAndGetTaskById(taskId);

      aiPayloadRef.current = {
        question_answer_document_id: taskData.courseSchemaRelation._id,
        answer_booklet_id: taskData.answerPdfDetails._id,
        questions_list: [],
      };

      const response = await axios.post(
        AI_STATUS_URL,
        {
          answer_booklet_id: taskData.answerPdfDetails._id,
        },
        {
          headers: getAuthHeaders(),
        }
      );

      const status = response.data?.ai_processing_status?.toLowerCase();

      if (status === "completed") {
        setAiPhase("completed");
      } else if (["processing", "pending", "running"].includes(status)) {
        setAiPhase("polling");
        startPolling();
      } else {
        setAiPhase("idle");
      }
    } catch (error) {
      console.log(error);
      setAiPhase("idle");
    } finally {
      setCheckingStatus(false);
    }
  };

  return (
    <div className="flex h-full justify-center  bg-white p-2">
      {/* Zoom Menu */}
      <aside className="me-2 flex items-center">
        <div className="flex items-center gap-2 bg-white px-2 py-1">
          {/* Zoom Out */}
          <Tooltip title="Zoom Out" arrow>
            <button
              onClick={zoomOut}
              className="flex items-center justify-center rounded-full p-2 text-[22px] text-gray-700 hover:bg-gray-200"
            >
              <FiZoomOut />
            </button>
          </Tooltip>

          <div className="relative">
            <Tooltip title="Zoom options" arrow>
              <button
                onClick={handleZoomMenu}
                className="flex items-center rounded-sm bg-gray-200 px-3 py-1 text-[16px] font-medium text-gray-800 hover:bg-gray-300"
              >
                {scalePercent}%
                <IoIosArrowDown className="ml-1 text-xs" />
              </button>
            </Tooltip>

            {isZoomMenuOpen && (
              <div className="absolute left-0 top-full z-20 mt-2 max-h-[200px] w-[100px] overflow-y-auto rounded-md border bg-white shadow-lg">
                <ul>{ZoomModal}</ul>
              </div>
            )}
          </div>

          {/* Zoom In */}
          <Tooltip title="Zoom In" arrow>
            <button
              onClick={zoomIn}
              className="flex items-center justify-center rounded-full p-2 text-[22px] text-gray-700 hover:bg-gray-200"
            >
              <FiZoomIn />
            </button>
          </Tooltip>
        </div>
      </aside>

      <div className="mx-2 mt-3.5 h-6 w-px bg-gray-300" />

      <Tooltip title="Rotate Left" arrow>
        <button
          className="mb-2 me-3 ml-1 mt-2 rounded-md bg-white px-2.5 py-2.5 text-[19px]"
          onClick={() => setRotation((r) => (r + 90) % 360)}
        >
          <FiRotateCw />
        </button>
      </Tooltip>

      <Tooltip title="Rotate Right" arrow>
        <button
          className="mb-2 me-2 mt-2 rounded-md bg-white px-2.5 py-2.5 text-[19px]"
          onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
        >
          <FiRotateCcw />
        </button>
      </Tooltip>

      <div className="mx-2 mt-3.5 h-6 w-px bg-gray-300" />

      {/* Drawing and Icon Selection */}
      <div className="align-center mb-2 me-2 flex justify-between gap-1 bg-white px-2 py-1">
        <Tooltip title="Pencil" arrow>
          <button
            className={`mt-2 flex rounded-md px-2 py-2 text-[19px] ${
              toolMode === "draw" ? "bg-white" : "bg-white"
            }`}
            onClick={() => {
              if (toolMode === "draw" && isDrawing) {
                setIsDrawing(false);
                setToolMode(null);
              } else {
                setIsDrawing(true);
                setToolMode("draw");
              }
            }}
          >
            <LuPencilLine />
          </button>
        </Tooltip>
        <Tooltip title="Eraser" arrow>
          <button
            className={`flex rounded-md px-2 py-[10px] text-[20px] ${
              toolMode === "erase" ? "bg-red-200" : "bg-white"
            }`}
            onClick={() => {
              setIsDrawing(true);
              setToolMode("erase");
            }}
          >
            🧽
          </button>
        </Tooltip>

        <Tooltip title="Change Colour" arrow>
          <button
            className={`flex rounded-md px-2 py-3 text-[18px] font-medium text-gray-900 hover:bg-gray-100 focus:outline-none ${"bg-white hover:bg-gray-100 "}`}
            onClick={() => {
              setShowPencilIconModal(!pencilIconModal);
            }}
          >
            <span
              className={`block transition-transform duration-300 ${
                pencilIconModal ? "rotate-180" : ""
              }`}
            >
              <IoIosArrowDown />
            </span>
          </button>
        </Tooltip>
        {pencilIconModal && (
          <div className="absolute z-10 mt-9 grid w-[240px] border-spacing-1 grid-cols-1 gap-2 border bg-gray-50 p-2 shadow-md sm:grid-cols-2 md:grid-cols-3">
            <SketchPicker
              color={color}
              disableAlpha
              onChangeComplete={handleChangeComplete}
            />

            <div className="col-span-6 mt-4">
              <label className="block text-sm font-medium text-gray-700">
                Stroke
              </label>
              <Slider
                value={strokeValue}
                onChange={handleSliderChange}
                aria-labelledby="input-slider"
                valueLabelDisplay="auto"
                max={20}
              />
              <div className="text-right text-sm text-gray-600">
                {strokeValue}pt
              </div>
            </div>

            <div className="col-span-6 mt-2">
              <label className="block text-sm font-medium text-gray-700">
                Opacity
              </label>
              <Slider
                defaultValue={100}
                min={1}
                max={100}
                onChange={(e, val) => setTempOpacity(val / 100)}
                valueLabelDisplay="auto"
              />
              <div className="text-right text-sm text-gray-600">54%</div>
            </div>

            <div className="col-span-6 mt-3">
              <button
                className="w-full rounded bg-blue-500 px-3 py-2 text-white hover:bg-blue-600"
                onClick={() => {
                  setSelectedColor(tempColor);
                  setCurrentStrokeWidth(tempStroke);
                  setOpacity(tempOpacity);
                  setShowPencilIconModal(false);
                }}
              >
                Save Settings
              </button>
            </div>
          </div>
        )}
      </div>
      <div className="mx-2 mt-3.5 h-6 w-px bg-gray-300" />
      {/* Add Comment Button */}
      <Tooltip title="Comment" arrow>
        <button
          className={
            comments
              ? "mb-2 me-2 mt-2 rounded-md bg-gray-400 px-2.5 py-2.5 text-[19px] font-medium text-gray-900 hover:bg-gray-500 focus:outline-none"
              : "mb-2 me-2 mt-2 rounded-md bg-white px-2.5 py-2.5 text-[19px] font-medium text-gray-900 hover:bg-gray-100 focus:outline-none"
          }
          onClick={() => setcomments(!comments)}
        >
          <BiCommentAdd />
        </button>
      </Tooltip>
      {/* Icon Modal Button and Modal */}
      <div className="mx-2 mt-3.5 h-6 w-px bg-gray-300" />
      <div className="relative flex">
        <div className="mb-2 me-2 flex w-[150px] justify-center bg-white">
          {!currentIcon && (
            <span className="mt-3 self-center font-poppins text-[16px] font-bold">
              No Icon Selected
            </span>
          )}
          {currentIcon && (
            <img
              src={currentIcon}
              width={40}
              height={30}
              className="md rounded p-1 shadow"
              alt="icon"
            />
          )}
        </div>

        <button
          onClick={() => setIconModal(!iconModal)}
          className="mb-2 me-2 rounded-md bg-white px-2.5 py-[20px] text-[20px] text-sm font-medium text-gray-900 hover:bg-gray-100 focus:outline-none"
        >
          <span
            className={`block transition-transform duration-300 ${
              iconModal ? "rotate-180" : ""
            }`}
          >
            <IoIosArrowDown />
          </span>
        </button>
        {iconModal && (
          <div className="absolute z-10 mt-11 grid h-[300px] w-[240px] border-spacing-1 grid-cols-1 gap-2 border bg-gray-50 p-2 shadow-md sm:grid-cols-2 md:grid-cols-3">
            {IconModal}
          </div>
        )}
      </div>
      <div className="mx-2 mt-3.5 h-6 w-px bg-gray-300" />
      <Tooltip title="Zoom Particular Place" arrow>
        <button
          className={`mb-2 me-2 mt-2 rounded-md px-2.5 py-2.5 text-[19px] ${
            magnifier ? "bg-blue-200" : "bg-white"
          }`}
          onClick={() => {
            setMagnifier((m) => !m);
            setShowLens((s) => !s);
          }}
        >
          <FiSearch />
        </button>
      </Tooltip>

      {magnifier && (
        <div className="ml-3 w-[140px]">
          <label className="text-xs font-medium">Lens Size</label>

          <Slider
            value={lensSize}
            min={100}
            max={400}
            onChange={(e, val) => setLensSize(val)}
            valueLabelDisplay="auto"
          />
        </div>
      )}

      <div className="mx-2 mt-3.5 h-6 w-px bg-gray-300" />

      <Tooltip title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"} arrow>
        <button
          onClick={toggleFullscreen}
          className="mb-2 me-2 mt-2 rounded-md bg-white px-2.5 py-2.5 text-[19px] hover:bg-gray-100"
        >
          {isFullscreen ? <FiMinimize /> : <FiMaximize />}
        </button>
      </Tooltip>

      {/* AI Button */}
      <div className="mx-2 mt-3.5 h-6 w-px bg-gray-300" />

      {/* <Tooltip title="AI Evaluator" arrow>
        <button
          onClick={openAIModal}
          className="flex items-center gap-2 rounded bg-blue-500 px-3 py-2 text-white disabled:opacity-70"
        >
          {isAiBusy && (
            <span className="border-t-transparent h-4 w-4 animate-spin rounded-full border-2 border-white" />
          )}
          AI
        </button>
      </Tooltip> */}
{/* 
      {showAI && (
        <div className="bg-black/50 fixed inset-0 z-50 flex items-center justify-center">
          <div className="w-[400px] rounded-lg bg-white p-5 shadow-lg">
            <h3 className="mb-4 text-lg font-semibold">AI Evaluation</h3>

            {checkingStatus ? (
              <div className="flex flex-col items-center gap-2 py-6">
                <span className="border-t-transparent h-8 w-8 animate-spin rounded-full border-4 border-blue-500" />
                <p className="text-sm text-gray-600">Checking AI Status...</p>
              </div>
            ) : (
              <>
                {aiPhase === "idle" && (
                  <div className="text-center">
                    <p className="mb-4 text-sm text-gray-600">
                      AI evaluation has not been started for this booklet.
                    </p>

                    <button
                      onClick={startAIProcess}
                      className="rounded bg-blue-600 px-4 py-2 text-white"
                    >
                      Start AI Process
                    </button>
                  </div>
                )}

                {isAiBusy && (
                  <div className="mb-2 flex flex-col items-center gap-2 py-4">
                    <span className="border-t-transparent h-8 w-8 animate-spin rounded-full border-4 border-blue-500" />

                    <p className="text-sm text-gray-600">
                      AI is already processing this booklet...
                    </p>
                  </div>
                )}

                {aiPhase === "completed" && (
                  <>
                    <input
                      type="text"
                      placeholder="Enter Question No (e.g. 1.B or 1.B,2,3.A)"
                      value={selectedQuestion}
                      onChange={(e) => setSelectedQuestion(e.target.value)}
                      className="w-full rounded border p-2"
                    />
                  </>
                )}

                <div className="mt-4 flex justify-end gap-2">
                  <button
                    onClick={() => setShowAI(false)}
                    className="rounded bg-gray-300 px-4 py-2"
                  >
                    Close
                  </button>

                  {aiPhase === "completed" && (
                    <button
                      onClick={handleAIEvaluation}
                      className="rounded bg-blue-600 px-4 py-2 text-white"
                    >
                      Evaluate
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )} */}
    </div>
  );
};

export default Tools;
