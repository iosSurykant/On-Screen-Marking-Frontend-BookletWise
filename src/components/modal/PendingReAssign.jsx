import React, { useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-toastify";

const ReassignModal = ({
  showPendingModal,
  users,
  setShowPendingModal,
  currentTask,
}) => {
  const [selectedUserId, setSelectedUserId] = useState("");
  const [loading, setLoading] = useState(false);
  const [userTaskStatus, setUserTaskStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // booklet states
  const [completedCount, setCompletedCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);

  // transfer states
  const [transferCount, setTransferCount] = useState(0);
  const [maxTransferCount, setMaxTransferCount] = useState(0);
  const [reassignType, setReassignType] = useState("pending");

  /* ------------------------------------------------
     FETCH CURRENT USER TASK STATUS
  ------------------------------------------------- */
  useEffect(() => {
    if (!showPendingModal || !currentTask?.userId?._id) return;

    const fetchUserTaskStatus = async () => {
      try {
        setLoading(true);

        const res = await axios.get(
          `${process.env.REACT_APP_API_URL}/api/tasks/user/task-status/${currentTask.userId._id}`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );

        setUserTaskStatus(res.data);
      } catch (error) {
        console.error("Failed to fetch user task status", error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserTaskStatus();
  }, [showPendingModal, currentTask]);

  /* ------------------------------------------------
     INITIALIZE COMPLETED / PENDING COUNTS
  ------------------------------------------------- */
  useEffect(() => {
    if (!userTaskStatus || !currentTask) return;

    // const matchedTask = userTaskStatus.tasks.find(
    //   (task) => task.subjectCode === currentTask.subjectCode
    // );

    const matchedTask = userTaskStatus.tasks.find(
      (task) =>
        task.subjectCode === currentTask.subjectCode &&
        task.taskId === currentTask._id
    );

    if (matchedTask) {
      const completed = matchedTask.booklets.completed;
      const total = matchedTask.booklets.total;
      const pending = total - completed;

      setCompletedCount(completed);
      setPendingCount(pending);

      setTransferCount(0);
      setMaxTransferCount(pending);
    }
  }, [userTaskStatus, currentTask]);

  const handleReassignType = (type) => {
    setReassignType(type);

    if (type === "completed") {
      setMaxTransferCount(completedCount);
    } else {
      setMaxTransferCount(pendingCount);
    }

    setTransferCount(0);
  };

  /* ------------------------------------------------
     HANDLE INPUT CHANGE (DYNAMIC PENDING UPDATE)
  ------------------------------------------------- */
  const handleTransferChange = (value) => {
    if (value < 1 || value > maxTransferCount) return;

    setTransferCount(value);
  };

  /* ------------------------------------------------
     SUBMIT REASSIGN
  ------------------------------------------------- */
  const handleReassign = async () => {
    console.log({
      selectedUserId,
      transferCount,
      maxTransferCount,
    });

    if (!selectedUserId) {
      toast.error("Please select a user");
      return;
    }

    if (!transferCount) {
      toast.error("Please select transfer count");
      return;
    }

    const token = localStorage.getItem("token");
    const decodedToken = JSON.parse(atob(token.split(".")[1]));

    const payload = {
      fromTaskId: currentTask._id,
      toUserId: selectedUserId,
      transferCount: Number(transferCount),
      reassignedBy: decodedToken.userId,
      taskType: currentTask.taskType,
      reassignType,
    };

    console.log("Payload", payload);

    try {
      setSubmitting(true);

      const res = await axios.post(
        `${process.env.REACT_APP_API_URL}/api/tasks/reassign/pending-booklets`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      console.log(res.data);

      toast.success("Reassigned successfully");

      setShowPendingModal(false);
    } catch (error) {
      console.error(error);

      toast.error(error?.response?.data?.message || "Reassignment failed.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!showPendingModal || !currentTask) return null;

  /* ------------------------------------------------
     RENDER
  ------------------------------------------------- */
  return (
    <div className="bg-black fixed inset-0 z-50 flex items-center justify-center bg-opacity-50 backdrop-blur-md">
      <div className="w-[460px] rounded-xl bg-white shadow-lg dark:bg-navy-700 dark:text-white">
        {/* HEADER */}
        <div className="flex justify-between border-b px-4 py-3">
          <h2 className="text-xl font-bold">Reassign Pending Task</h2>
          <span
            className="cursor-pointer text-gray-600 hover:text-red-600"
            onClick={() => setShowPendingModal(false)}
          >
            ✕
          </span>
        </div>

        {/* TASK INFO */}
        <div className="space-y-1 bg-gray-50 px-4 py-3 text-sm dark:bg-navy-800">
          <div>
            <strong>Assigned User:</strong> {currentTask.userId?.name} (
            {currentTask.userId?.email})
          </div>
        </div>

        {/* PROGRESS & PENDING (DYNAMIC) */}
        <div className="px-4 py-3 text-sm">
          <div>
            <strong>In Progress / Completed:</strong> {completedCount}
          </div>
          <div>
            <strong>Pending (after transfer):</strong> {pendingCount}
          </div>
        </div>

        <div className="px-4 py-2">
          <label className="mb-2 block text-sm font-medium">
            Select Reassign Type
          </label>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleReassignType("pending")}
              className={`flex-1 rounded-lg border py-2 text-sm font-medium ${
                reassignType === "pending"
                  ? "bg-indigo-600 text-white"
                  : "text-black bg-white"
              }`}
            >
              Pending ({pendingCount})
            </button>

            <button
              type="button"
              onClick={() => handleReassignType("completed")}
              className={`flex-1 rounded-lg border py-2 text-sm font-medium ${
                reassignType === "completed"
                  ? "bg-indigo-600 text-white"
                  : "text-black bg-white"
              }`}
            >
              Completed ({completedCount})
            </button>
          </div>
        </div>

        {/* TRANSFER INPUT */}
        <div className="px-4 py-2">
          <label className="mb-1 block text-sm font-medium">
            Transfer {reassignType} Booklets
          </label>

          <select
            value={transferCount}
            onChange={(e) => handleTransferChange(Number(e.target.value))}
            className="w-full rounded-lg border p-2 dark:bg-navy-700"
          >
            <option value="" disabled>
              Select count
            </option>

            {Array.from({ length: maxTransferCount }, (_, index) => (
              <option key={index + 1} value={index + 1}>
                {index + 1}
              </option>
            ))}
          </select>

          <p className="mt-1 text-xs text-gray-500">
            Available Count: {maxTransferCount}
          </p>
        </div>

        {/* SELECT USER */}
        <div className="px-4 py-3">
          <label className="mb-1 block text-sm font-medium">Reassign To</label>
          <select
            className="w-full rounded-lg border p-2 dark:bg-navy-700"
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
          >
            <option value="">Select User</option>
            {users.map((user) => (
              <option key={user._id} value={user._id}>
                {user.name} ({user.email})
              </option>
            ))}
          </select>
        </div>

        {/* ACTION */}
        <div className="px-4 pb-4">
          <button
            // disabled={
            //   !selectedUserId ||
            //   submitting ||
            //   transferCount < 1 ||
            //   transferCount > maxTransferCount
            // }
            onClick={handleReassign}
            className="w-full rounded-md bg-indigo-600 py-2 font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? "Reassigning..." : "Submit"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReassignModal;
