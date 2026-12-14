import React, { useEffect, useState } from "react";
import axios from "axios";

const Modal = ({ children, onClose, title }) => {
  return (
    <div className="bg-black/50 fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="max-h-[90vh] w-full max-w-6xl overflow-y-auto rounded-xl bg-white shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b bg-white px-6 py-4">
          <h2 className="text-2xl font-bold">{title}</h2>
          <button
            onClick={onClose}
            className="rounded bg-red-500 px-4 py-2 text-white hover:bg-red-600"
          >
            Close
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
};

const MIS = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userDetails, setUserDetails] = useState(null);
  const [efficiency, setEfficiency] = useState(null);
  const [subjectAverageMarks, setSubjectAverageMarks] = useState(null);
  const [evaluatorAverageMarks, setEvaluatorAverageMarks] = useState([]);
  const [passFail, setPassFail] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [questionAttemptAnalysis, setQuestionAttemptAnalysis] = useState(null);

  const today = new Date().toISOString().split("T")[0];

  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);

  const [dashboardData, setDashboardData] = useState(null);

  const token =
    localStorage.getItem("token") ||
    JSON.parse(localStorage.getItem("user") || "{}")?.token;

  const axiosConfig = {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await axios.get(
        `${process.env.REACT_APP_API_URL}/api/mis/all-user/login-logs`,
        axiosConfig
      );

      if (res.data?.success) {
        const uniqueUsers = [];
        const userMap = new Map();

        res.data.data.forEach((log) => {
          const userId = log.user?._id;
          if (!userMap.has(userId)) {
            userMap.set(userId, {
              ...log.user,
              status: log.status,
              loginAt: log.loginAt,
              logoutAt: log.logoutAt,
              totalSessions: 1,
            });
          } else {
            userMap.get(userId).totalSessions += 1;
          }
        });

        userMap.forEach((value) => uniqueUsers.push(value));
        setUsers(uniqueUsers);
      }
    } catch (error) {
      console.error("Failed to load users", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadUserData = async (
    userId,
    selectedFrom = fromDate,
    selectedTo = toDate
  ) => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/api/mis/user-data/${userId}/date-range/download`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          params: {
            from: selectedFrom,
            to: selectedTo,
          },
          responseType: "blob",
        }
      );

      const blob = new Blob([response.data], {
        type: "text/csv;charset=utf-8;",
      });

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `${selectedUser?.name || "user"}-report.csv`
      );

      document.body.appendChild(link);
      link.click();

      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download failed:", error);
    }
  };

  const openUserMIS = async (
    userId,
    user,
    selectedFrom = fromDate,
    selectedTo = toDate
  ) => {
    try {
      setModalOpen(true);
      setModalLoading(true);
      setSelectedUser(user);

      const [dashboardRes, attemptAnalysisRes, averageMarksRes] =
        await Promise.all([
          axios.get(
            `${process.env.REACT_APP_API_URL}/api/mis/user-data/${userId}/date-range`,
            {
              ...axiosConfig,
              params: {
                from: selectedFrom,
                to: selectedTo,
              },
            }
          ),

          axios.get(
            `${process.env.REACT_APP_API_URL}/api/mis/question-attempt-analysis`,
            axiosConfig
          ),

          axios.get(
            `${process.env.REACT_APP_API_URL}/api/mis/subject-average-marks`,
            axiosConfig
          ),
        ]);

      const dashboard = dashboardRes.data;

      setDashboardData(dashboard);

      setUserDetails(dashboard.user || null);
      setEfficiency(dashboard.efficiency || null);
      setPassFail(dashboard.passFailSummary || null);

      // averageMarks from dashboard API
      setEvaluatorAverageMarks(dashboard.averageMarks || []);

      // remaining common MIS APIs
      setQuestionAttemptAnalysis(
        attemptAnalysisRes.data?.data || attemptAnalysisRes.data || []
      );

      setSubjectAverageMarks(
        averageMarksRes.data?.data || averageMarksRes.data || []
      );
    } catch (error) {
      console.error("Failed to load MIS details", error);
    } finally {
      setModalLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const closeModal = () => {
    setModalOpen(false);
    setSelectedUser(null);
    setUserDetails(null);
    setEfficiency(null);
    setPassFail(null);
    setSubjectAverageMarks(null);
    setEvaluatorAverageMarks([]);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-6">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8">
          <h1 className="mb-2 text-4xl font-bold text-gray-800">
            MIS Dashboard
          </h1>
          <p className="text-gray-600">User Performance & Login Analytics</p>
        </div>

        {/* Summary Cards */}
        <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-4">
          <div className="rounded-xl bg-white p-6 shadow">
            <p className="text-gray-500">Total Users</p>
            <h2 className="text-3xl font-bold">{users.length}</h2>
          </div>
          <div className="rounded-xl bg-white p-6 shadow">
            <p className="text-gray-500">Online Users</p>
            <h2 className="text-3xl font-bold text-green-600">
              {users.filter((u) => u.status === 1).length}
            </h2>
          </div>
          <div className="rounded-xl bg-white p-6 shadow">
            <p className="text-gray-500">Offline Users</p>
            <h2 className="text-3xl font-bold text-red-600">
              {users.filter((u) => u.status === 0).length}
            </h2>
          </div>
          <div className="rounded-xl bg-white p-6 shadow">
            <p className="text-gray-500">Total Sessions</p>
            <h2 className="text-3xl font-bold">
              {users.reduce((sum, user) => sum + user.totalSessions, 0)}
            </h2>
          </div>
        </div>

        {/* User Cards */}
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-16 w-16 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {users.map((user) => (
              <div
                key={user._id}
                onClick={() => openUserMIS(user._id, user)}
                className="cursor-pointer rounded-xl bg-white p-6 shadow-lg transition hover:shadow-2xl"
              >
                <div className="flex items-start justify-between">
                  <h3 className="text-xl font-bold">{user.name}</h3>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      user.status === 1
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {user.status === 1 ? "Online" : "Offline"}
                  </span>
                </div>
                <p className="mt-3 text-sm text-gray-500">{user.email}</p>
                <p className="mt-3 capitalize">
                  <strong>Role:</strong> {user.role}
                </p>
                <p className="mt-2">
                  <strong>Sessions:</strong> {user.totalSessions}
                </p>
                <p className="mt-2 text-sm text-gray-500">Last Login</p>
                <p className="text-sm">
                  {new Date(user.loginAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* MIS Modal */}
        {modalOpen && (
          <div className=" mt-10">
            <Modal
              className=" mt-10"
              title={`MIS Report - ${selectedUser?.name || ""}`}
              onClose={closeModal}
            >
              <div className="mb-4 flex justify-end">
                <button
                  onClick={() =>
                    handleDownloadUserData(selectedUser?._id, fromDate, toDate)
                  }
                  className="rounded-lg bg-blue-600 px-4 py-2 text-white transition hover:bg-blue-700"
                >
                  Download User Data ZIP
                </button>
              </div>

              <div className="mb-6 flex flex-wrap items-end gap-4 rounded-lg bg-gray-50 p-4">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    From Date
                  </label>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="rounded-lg border px-3 py-2 outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    To Date
                  </label>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="rounded-lg border px-3 py-2 outline-none focus:border-blue-500"
                  />
                </div>

                <button
                  onClick={() =>
                    openUserMIS(
                      selectedUser?._id,
                      selectedUser,
                      fromDate,
                      toDate
                    )
                  }
                  className="rounded-lg bg-green-600 px-5 py-2 text-white transition hover:bg-green-700"
                >
                  Apply Filter
                </button>

                <button
                  onClick={() => {
                    const today = new Date().toISOString().split("T")[0];
                    setFromDate(today);
                    setToDate(today);

                    openUserMIS(selectedUser?._id, selectedUser, today, today);
                  }}
                  className="rounded-lg bg-gray-600 px-5 py-2 text-white transition hover:bg-gray-700"
                >
                  Today
                </button>
              </div>
              {modalLoading ? (
                <div className="flex justify-center py-20">
                  <div className="h-16 w-16 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600"></div>
                </div>
              ) : (
                <>
                  {/* User Info */}
                  {userDetails && (
                    <>
                      <h3 className="mb-4 text-xl font-bold">
                        User Information
                      </h3>
                      <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-4">
                        <div className="rounded bg-gray-50 p-4">
                          <p>Name</p>
                          <h4 className="font-bold">{userDetails?.name}</h4>
                        </div>
                        <div className="rounded bg-gray-50 p-4">
                          <p>Email</p>
                          <h4>{userDetails?.email}</h4>
                        </div>
                        <div className="rounded bg-gray-50 p-4">
                          <p>Mobile</p>
                          <h4>{userDetails?.mobile}</h4>
                        </div>
                        <div className="rounded bg-gray-50 p-4">
                          <p>Role</p>
                          <h4>{userDetails?.role}</h4>
                        </div>
                      </div>
                    </>
                  )}

                  {/* Efficiency */}
                  {efficiency && (
                    <div className="mb-6 rounded bg-purple-50 p-6">
                      <h3 className="mb-4 text-xl font-bold">
                        Efficiency Report
                      </h3>

                      <div className="mb-4">
                        <span className="rounded bg-purple-200 px-3 py-1 text-sm font-semibold">
                          {efficiency.assignmentType?.toUpperCase()} WISE
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                        <div>
                          <p>Total Assigned</p>
                          <h4 className="text-xl font-bold">
                            {efficiency.assigned}
                          </h4>
                        </div>

                        <div>
                          <p>Completed</p>
                          <h4 className="text-xl font-bold text-green-600">
                            {efficiency.completed}
                          </h4>
                        </div>

                        <div>
                          <p>Remaining</p>
                          <h4 className="text-xl font-bold text-red-600">
                            {efficiency.remaining}
                          </h4>
                        </div>

                        <div>
                          <p>Efficiency</p>
                          <h4 className="text-3xl font-bold text-blue-600">
                            {efficiency.efficiency}%
                          </h4>
                        </div>
                      </div>

                      <div className="mt-4 rounded bg-white p-4">
                        <div className="mt-6 space-y-3">
                          {efficiency.subjects?.map((subject) => (
                            <div
                              key={subject.subjectId}
                              className="flex items-center justify-between rounded-lg border bg-white px-6 py-4 shadow-sm"
                            >
                              <div className="w-1/5">
                                <p className="font-semibold">
                                  {subject.subjectName}
                                </p>
                                <p className="text-sm text-gray-500">
                                  {subject.subjectCode}
                                </p>
                              </div>

                              <div className="text-center">
                                <p className="text-xs text-gray-500">
                                  Assigned
                                </p>
                                <p className="font-bold">{subject.assigned}</p>
                              </div>

                              <div className="text-center">
                                <p className="text-xs text-gray-500">
                                  Completed
                                </p>
                                <p className="font-bold text-green-600">
                                  {subject.completed}
                                </p>
                              </div>

                              <div className="text-center">
                                <p className="text-xs text-gray-500">
                                  Remaining
                                </p>
                                <p className="font-bold text-red-600">
                                  {subject.remaining}
                                </p>
                              </div>

                              <div className="text-center">
                                <p className="text-xs text-gray-500">
                                  Efficiency
                                </p>
                                <p className="text-xl font-bold text-blue-600">
                                  {subject.efficiency}%
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                        {efficiency.user?.maxBooklets && (
                          <p>
                            <strong>Max Booklets:</strong>{" "}
                            {efficiency.user.maxBooklets}
                          </p>
                        )}
                        {efficiency.user?.limitType && (
                          <p>
                            <strong>Limit Type:</strong>{" "}
                            {efficiency.user.limitType}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Pass/Fail */}
                  {passFail && (
                    <div className="mb-6 rounded bg-orange-50 p-6">
                      <h3 className="mb-4 text-xl font-bold">
                        Pass / Fail Summary
                      </h3>

                      <div className="grid grid-cols-2 gap-4 md:grid-cols-6">
                        <div>
                          <p>Total Students</p>
                          <h4 className="text-xl font-bold">
                            {passFail.totalStudents}
                          </h4>
                        </div>

                        <div>
                          <p>Checked</p>
                          <h4 className="text-xl font-bold text-blue-600">
                            {passFail.checkedStudents}
                          </h4>
                        </div>

                        <div>
                          <p>Passed</p>
                          <h4 className="text-xl font-bold text-green-600">
                            {passFail.passedStudents}
                          </h4>
                        </div>

                        <div>
                          <p>Failed</p>
                          <h4 className="text-xl font-bold text-red-600">
                            {passFail.failedStudents}
                          </h4>
                        </div>

                        <div>
                          <p>Pass %</p>
                          <h4 className="text-xl font-bold text-green-600">
                            {passFail.passPercentage}%
                          </h4>
                        </div>

                        <div>
                          <p>Fail %</p>
                          <h4 className="text-xl font-bold text-red-600">
                            {passFail.failPercentage}%
                          </h4>
                        </div>
                      </div>

                      <div className="mt-6 space-y-3">
                        {passFail.subjects?.map((subject) => (
                          <div
                            key={subject.subjectId}
                            className="flex items-center justify-between rounded-lg border bg-white px-6 py-4 shadow-sm"
                          >
                            <div className="w-1/5">
                              <p className="font-semibold">
                                {subject.subjectName}
                              </p>
                              <p className="text-sm text-gray-500">
                                {subject.subjectCode}
                              </p>
                            </div>

                            <div className="text-center">
                              <p className="text-xs text-gray-500">Total</p>
                              <p className="font-bold">
                                {subject.totalStudents}
                              </p>
                            </div>

                            <div className="text-center">
                              <p className="text-xs text-gray-500">Checked</p>
                              <p className="font-bold text-blue-600">
                                {subject.checkedStudents}
                              </p>
                            </div>

                            <div className="text-center">
                              <p className="text-xs text-gray-500">Passed</p>
                              <p className="font-bold text-green-600">
                                {subject.passedStudents}
                              </p>
                            </div>

                            <div className="text-center">
                              <p className="text-xs text-gray-500">Failed</p>
                              <p className="font-bold text-red-600">
                                {subject.failedStudents}
                              </p>
                            </div>

                            <div className="text-center">
                              <p className="text-xs text-gray-500">Pass %</p>
                              <p className="font-bold text-green-600">
                                {subject.passPercentage}%
                              </p>
                            </div>

                            <div className="text-center">
                              <p className="text-xs text-gray-500">Fail %</p>
                              <p className="font-bold text-red-600">
                                {subject.failPercentage}%
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Booklet Wise */}
                      {/* <div className="mt-6 rounded bg-white p-4">
                        <h4 className="mb-3 text-lg font-bold">Booklet Wise</h4>

                        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                          <div>
                            <p>Total</p>
                            <h4>{passFail.bookletWise?.totalStudents}</h4>
                          </div>

                          <div>
                            <p>Checked</p>
                            <h4>{passFail.bookletWise?.checkedStudents}</h4>
                          </div>

                          <div>
                            <p>Passed</p>
                            <h4>{passFail.bookletWise?.passed}</h4>
                          </div>

                          <div>
                            <p>Failed</p>
                            <h4>{passFail.bookletWise?.failed}</h4>
                          </div>
                        </div>
                      </div> */}

                      {/* Question Wise */}
                      {/* <div className="mt-4 rounded bg-white p-4">
                      <h4 className="mb-3 text-lg font-bold">Question Wise</h4>

                      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                        <div>
                          <p>Total</p>
                          <h4>{passFail.questionWise?.totalStudents}</h4>
                        </div>

                        <div>
                          <p>Checked</p>
                          <h4>{passFail.questionWise?.checkedStudents}</h4>
                        </div>

                        <div>
                          <p>Passed</p>
                          <h4>{passFail.questionWise?.passed}</h4>
                        </div>

                        <div>
                          <p>Failed</p>
                          <h4>{passFail.questionWise?.failed}</h4>
                        </div>
                      </div>
                    </div> */}
                    </div>
                  )}

                  {evaluatorAverageMarks?.length > 0 && (
                    <div className="bg-emerald-50 mb-6 mt-5 rounded p-6">
                      <h3 className="mb-4 text-xl font-bold">
                        Evaluator Subject Average Marks
                      </h3>

                      <div className="space-y-3">
                        {evaluatorAverageMarks.map((subject) => (
                          <div
                            key={subject.subjectId}
                            className="flex items-center justify-between rounded-lg border bg-white px-6 py-4 shadow-sm"
                          >
                            {/* Subject */}
                            <div className="w-1/4">
                              <p className="text-lg font-semibold">
                                {subject.subjectName}
                              </p>
                              <p className="text-sm text-gray-500">
                                {subject.subjectCode}
                              </p>
                            </div>

                            {/* Booklets */}
                            <div className="text-center">
                              <p className="text-xs text-gray-500">Booklets</p>
                              <p className="text-lg font-bold text-blue-600">
                                {subject.totalBooklets}
                              </p>
                            </div>

                            {/* Total Marks */}
                            <div className="text-center">
                              <p className="text-xs text-gray-500">
                                Total Marks
                              </p>
                              <p className="text-lg font-bold">
                                {subject.totalMarks}
                              </p>
                            </div>

                            {/* Average Marks */}
                            <div className="text-center">
                              <p className="text-xs text-gray-500">
                                Average Marks
                              </p>
                              <p className="text-xl font-bold text-green-600">
                                {subject.averageMarks}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {dashboardData?.attendance && (
                    <div className="mb-6 rounded bg-blue-50 p-6">
                      <h3 className="mb-4 text-xl font-bold">
                        Attendance Summary
                      </h3>

                      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                        <div>
                          <p>Total Days</p>
                          <h4 className="text-2xl font-bold">
                            {dashboardData.attendance.totalDays}
                          </h4>
                        </div>

                        <div>
                          <p>Present Days</p>
                          <h4 className="text-2xl font-bold text-green-600">
                            {dashboardData.attendance.presentDays}
                          </h4>
                        </div>

                        <div>
                          <p>Absent Days</p>
                          <h4 className="text-2xl font-bold text-red-600">
                            {dashboardData.attendance.absentDays}
                          </h4>
                        </div>

                        <div>
                          <p>Attendance %</p>
                          <h4 className="text-2xl font-bold text-blue-600">
                            {dashboardData.attendance.attendancePercentage}%
                          </h4>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Login History */}
                  {dashboardData?.loginSummary?.loginLogs?.length > 0 && (
                    <>
                      <h3 className="mb-4 text-xl font-bold">Login History</h3>
                      <div className="overflow-x-auto">
                        <table className="w-full border">
                          <thead className="bg-gray-100">
                            <tr>
                              <th className="border p-3">Session</th>
                              <th className="border p-3">Login</th>
                              <th className="border p-3">Logout</th>
                              <th className="border p-3">Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {dashboardData.loginSummary.loginLogs.map((log) => (
                              <tr key={log._id}>
                                <td className="border p-3">{log.sessionId}</td>
                                <td className="border p-3">
                                  {new Date(log.loginAt).toLocaleString()}
                                </td>
                                <td className="border p-3">
                                  {log.logoutAt
                                    ? new Date(log.logoutAt).toLocaleString()
                                    : "Active"}
                                </td>
                                <td className="border p-3">
                                  {log.status === 1 ? "Active" : "Closed"}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}

                  {questionAttemptAnalysis?.length > 0 && (
                    <div className="mb-6 mt-5 rounded bg-cyan-50 p-6">
                      <h3 className="mb-4 text-xl font-bold">
                        Subject Analytics
                      </h3>

                      <div className="space-y-4">
                        {questionAttemptAnalysis.map((subject) => (
                          <div
                            key={subject.subjectId}
                            className="rounded-lg bg-white p-4 shadow"
                          >
                            <div className="mb-4 flex items-center justify-between">
                              <div>
                                <h4 className="text-lg font-bold">
                                  {subject.subjectName}
                                </h4>
                                <p className="text-sm text-gray-500">
                                  {subject.subjectCode}
                                </p>
                              </div>

                              <div className="rounded bg-blue-100 px-3 py-2">
                                <p className="text-sm">Booklets</p>
                                <p className="font-bold">
                                  {subject.totalBooklets}
                                </p>
                              </div>
                            </div>

                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                              {/* Most Attempted */}
                              <div className="rounded bg-green-50 p-4">
                                <h5 className="mb-2 font-bold text-green-700">
                                  Most Attempted Questions
                                </h5>

                                <div className="flex flex-wrap gap-2">
                                  {subject.mostAttempted.map((q) => (
                                    <span
                                      key={q}
                                      className="rounded-full bg-green-200 px-3 py-1 text-sm"
                                    >
                                      {q}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              {/* Least Attempted */}
                              <div className="rounded bg-red-50 p-4">
                                <h5 className="mb-2 font-bold text-red-700">
                                  Least Attempted Questions
                                </h5>

                                <div className="flex flex-wrap gap-2">
                                  {subject.leastAttempted.map((q) => (
                                    <span
                                      key={q}
                                      className="rounded-full bg-red-200 px-3 py-1 text-sm"
                                    >
                                      {q}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {subjectAverageMarks?.length > 0 && (
                    <div className="mb-6 mt-5 rounded bg-yellow-50 p-6">
                      <h3 className="mb-4 text-xl font-bold">
                        Subject Average Marks
                      </h3>

                      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        {subjectAverageMarks.map((subject) => (
                          <div
                            key={subject.subjectId}
                            className="rounded-lg bg-white p-4 shadow"
                          >
                            <h4 className="text-lg font-bold">
                              {subject.subjectName}
                            </h4>

                            <p className="text-gray-500">
                              {subject.subjectCode}
                            </p>

                            <div className="mt-3">
                              <p>Average Marks</p>
                              <h2 className="text-2xl font-bold text-blue-600">
                                {subject.averageMarks}
                              </h2>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </Modal>
          </div>
        )}
      </div>
    </div>
  );
};

export default MIS;
