import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom"; // Import useNavigate
import { getAllUsers } from "services/common";
import Modal from "../../../components/modal/Modal";
import axios from "axios";
import { toast } from "react-toastify";
import ConfirmationModal from "components/modal/ConfirmationModal";
import { DataGrid, GridToolbar } from "@mui/x-data-grid";
import { MdCreateNewFolder } from "react-icons/md";
import { FiEdit } from "react-icons/fi";
import { MdAutoDelete } from "react-icons/md";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import { useMutation, useQuery } from "@tanstack/react-query";
import Tooltip from "@mui/material/Tooltip";

const Index = () => {
  // const [users, setUsers] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [confirmationModal, setConfirmationModal] = useState(false);
  const [userId, setUserId] = useState("");
  const [isDarkMode, setIsDarkMode] = useState(false);
  const loggedInUserId = localStorage.getItem("userId");
  const [userData, setUserData] = useState([]);

  useEffect(() => {
    // Check if the `dark` mode is applied to the `html` element
    const htmlElement = document.body; // `html` element
    const checkDarkMode = () => {
      const isDark = htmlElement.classList.contains("dark");
      setIsDarkMode(isDark);
    };

    // Initial check
    checkDarkMode();
    // Optionally, observe for changes if the theme might toggle dynamically
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(htmlElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    return () => observer.disconnect();
  }, []);

  const darkTheme = createTheme({
    palette: {
      mode: "dark", // Use 'light' for light mode
      background: {
        default: "#111c44", // Background for dark mode
      },
      text: {
        primary: "#ffffff", // White text for dark mode
      },
    },
  });

  const navigate = useNavigate();

  const {
    data: users = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["users"],
    queryFn: getAllUsers,
  });

  useEffect(() => {
    if (!isOpen) {
      refetch();
    }
  }, [isOpen, refetch]);

  const visibleFields = ["name", "email", "mobile", "role", "date"];

  const handleClick = (user) => {
    setSelectedUser(user);
    setIsOpen(true);
  };

  const deletionMutation = useMutation({
    mutationFn: async (userId) => {
      const token = localStorage.getItem("token");

      const response = await axios.delete(
        `${process.env.REACT_APP_API_URL}/api/auth/removeUser/${userId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      return response.data;
    },
    onSuccess: (data) => {
      toast.success(data.message);
      setConfirmationModal(false);
      setUserId("");
      refetch();
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Error deleting user");
      console.log(error);
    },
  });

  const onUserRemoveHandler = () => {
    deletionMutation.mutate(userId);
  };

  useEffect(() => {
    const fetchEvaluatorsData = async () => {
      try {
        const userEvaluatorMapping = await Promise.all(
          users.map(async (user) => {
            const evaluatorNames = await Promise.all(
              (user.evaluators || []).map(async (evalId) => {
                const response = await axios.get(
                  `${process.env.REACT_APP_API_URL}/api/auth/${evalId}`,
                  {
                    headers: {
                      Authorization: `Bearer ${localStorage.getItem("token")}`,
                    },
                  }
                );
                return response.data.name;
              })
            );

            return {
              ...user,
              evaluatorsName: evaluatorNames,
            };
          })
        );

        setUserData(userEvaluatorMapping);
      } catch (error) {
        console.error(error);
      }
    };

    if (users.length > 0) {
      fetchEvaluatorsData(); // ✅ call async function
    }
  }, [users]);

  useEffect(() => {
    if (!users || users.length === 0) return; // no users yet
    if (userData.length > 0) return;
    const fetchsubjectCode = async () => {
      try {
        // Create an array of promises for fetching subjects for each user
        const userSubjectMapping = await Promise.all(
          users.map(async (user) => {
            const subjectCode = await Promise.all(
              user.subjectCode.map(async (subjectCode) => {
                const response = await axios.get(
                  `${process.env.REACT_APP_API_URL}/api/subjects/getbyid/subject/${subjectCode}`,
                  {
                    headers: {
                      Authorization: `Bearer ${localStorage.getItem("token")}`,
                    },
                  }
                );
                // console.log(response)
                return response.data.code; // Subject name for this code
              })
            );
            return {
              ...user,
              subjectCode, // Add fetched subject names to the user object
            };
          })
        );
        // console.log(userSubjectMapping)
        setUserData(userSubjectMapping);
      } catch (error) {
        console.error("Error fetching subject names:", error);
      }
    };

    fetchsubjectCode();
  }, [users]);

  const rows = users?.map((user) => {
    // Find the matching user in userData by ID
    const matchedUser = userData.find((data) => data._id === user._id);
    // console.log(matchedUser)

    return {
      id: user?._id,
      name: user?.name,
      email: user?.email,
      mobile: user?.mobile,
      role: user?.role,
      date: new Date(user?.date).toLocaleDateString(), // Format date
      permissions: user?.permissions,
      subjectCode: user?.subjectCode || [],
      evaluators: user?.evaluators || [],
      maxBooklets: user?.maxBooklets || 0,
      deputyHead: user.deputyHead,
      limitType: user?.limitType || "total",
      subjectName: matchedUser?.subjectCode || [],
      evaluatorsName: matchedUser?.evaluators || [], // Use the subjectCode from userData
    };
  });

  // console.log(users);

  const columns = [
    { field: "name", headerName: "Name", flex: 0.7 },
    { field: "email", headerName: "Email", flex: 1 },
    { field: "mobile", headerName: "Mobile", flex: 0.7 },
    { field: "role", headerName: "Role", flex: 0.6 },
    { field: "date", headerName: "Date", flex: 0.5 },
    { field: "permissions", headerName: "Permissions", flex: 1 },

    { field: "maxBooklets", headerName: "Max Booklets", flex: 0.5 },
    {
      field: "edit",
      headerName: "Edit",

      renderCell: (params) => (
        <Tooltip title="update User details and password" arrow placement="top">
          <div
            className="mt-1 flex cursor-pointer justify-center rounded px-3 py-2 text-center font-medium text-indigo-400"
            onClick={() => {
              handleClick(params.row);
            }}
          >
            <FiEdit className="size-6" />
          </div>
        </Tooltip>
      ),
    },
    {
      field: "delete",
      headerName: "Remove",
      renderCell: (params) =>
        params.row.id !== loggedInUserId && (
          <Tooltip title="Delete User " arrow placement="top">
            <div
              className="mt-1 flex cursor-pointer justify-center rounded px-3 py-2 text-center font-medium text-red-600"
              onClick={() => {
                setConfirmationModal(true);
                setUserId(params.row.id);
              }}
            >
              <MdAutoDelete className="size-6" />
            </div>
          </Tooltip>
        ),
    },
  ];
  if (isLoading) return <div>Loading...</div>;
  if (isError) return <div>Error fetching users</div>;
  return (
    <div className="ml-10 mr-4 mt-12 overflow-x-auto rounded-md">
      {/* <table className="min-w-full table-auto divide-y divide-gray-300 bg-white text-sm dark:bg-navy-700">
        <thead className="bg-gray-100 dark:bg-navy-800">
          <tr>
            {visibleFields?.map((key) => (
              <th
                key={key}
                className="text-md whitespace-nowrap px-6 py-3 text-left font-bold uppercase tracking-wider text-gray-700 dark:text-white"
              >
                {key.charAt(0).toUpperCase() + key.slice(1)}
              </th>
            ))}
            <th className="text-md whitespace-nowrap px-6 py-3 text-left font-bold  uppercase tracking-wider text-gray-700 dark:text-white">
              Edit
            </th>
            <th className="text-md whitespace-nowrap px-6 py-3 text-left font-bold uppercase tracking-wider text-gray-700 dark:text-white">
              Remove
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-gray-200 bg-white">
          {users &&
            users?.map((user) => (
              <tr key={user._id} className="bg-white hover:bg-gray-50">
                {visibleFields?.map((field) => (
                  <td
                    key={field}
                    className="whitespace-nowrap px-6 py-4 text-sm text-gray-700 dark:bg-navy-700 dark:text-white"
                  >
                    {field === "date"
                      ? new Date(user[field]).toLocaleDateString()
                      : user[field]}
                  </td>
                ))}

                <td className="whitespace-nowrap px-6 py-4 dark:bg-navy-700">
                  <button
                    className="inline-block rounded bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-700"
                    onClick={() => handleClick(user)}
                  >
                    Edit
                  </button>
                </td>

                {user._id !== localStorage.getItem("userId") && (
                  <td className="whitespace-nowrap px-6 py-4 dark:bg-navy-700">
                    <button
                      className="inline-block rounded bg-red-600 px-4 py-2 text-xs font-medium text-white hover:bg-red-700"
                      onClick={() => {
                        setConfirmationModal(true);
                        setUserId(user._id);
                      }}
                    >
                      Remove
                    </button>
                  </td>
                )}
              </tr>
            ))}
        </tbody>
      </table> */}

      {isDarkMode ? (
        <ThemeProvider theme={darkTheme}>
          <DataGrid
            className="dark:bg-navy-700"
            rows={rows}
            columns={columns}
            slots={{ toolbar: GridToolbar }}
            sx={{
              "& .MuiDataGrid-columnHeaders": {
                fontWeight: 900,
                fontSize: "1rem",
                backgroundColor: "rgba(255, 255, 255, 0.1)", // Header background for dark mode
                color: "#ffffff", // Force header text to white
              },
              "& .MuiDataGrid-cell": {
                fontSize: "0.80rem",
                color: "#ffffff", // Force cell text to white
              },
              "& .MuiDataGrid-row:hover": {
                backgroundColor: "rgba(255, 255, 255, 0.1)", // Hover effect for dark mode
              },
              "& .MuiTablePagination-root": {
                color: "#ffffff", // Pagination text color
              },
              "& .MuiDataGrid-footerContainer": {
                backgroundColor: "#111c44", // Footer background for dark mode
                color: "#ffffff", // Footer text color
              },
              "& .MuiDataGrid-toolbarContainer button": {
                color: "#ffffff", // Toolbar button color
              },
              "& .MuiDataGrid-toolbarContainer svg": {
                fill: "#ffffff", // Toolbar icon color
              },
            }}
          />
        </ThemeProvider>
      ) : (
        <div
          style={{ maxHeight: "600px", width: "100%" }}
          className="dark:bg-navy-700"
        >
          <DataGrid
            rows={rows}
            columns={columns}
            slots={{ toolbar: GridToolbar }}
            sx={{
              "& .MuiDataGrid-columnHeaders": {
                fontWeight: 900,
                fontSize: "1rem",
                backgroundColor: "#ffffff",
                borderBottom: "1px solid rgba(0, 0, 0, 0.2)",
              },
              "& .MuiTablePagination-root": {
                color: "#000000", // Text color for pagination controls
              },
              "& .MuiDataGrid-cell": {
                fontSize: "0.80rem", // Smaller row text
                color: "#000000", // Cell text color in dark mode
              },
              "& .MuiDataGrid-row:hover": {
                backgroundColor: "rgba(255, 255, 255, 0.1)", // Optional hover effect in dark mode
              },
            }}
          />
        </div>
      )}

      {/* Render the modal when isOpen is true */}
      {isOpen && (
        <Modal user={selectedUser} isOpen={isOpen} setIsOpen={setIsOpen} />
      )}

      <ConfirmationModal
        confirmationModal={confirmationModal}
        onSubmitHandler={onUserRemoveHandler}
        setConfirmationModal={setConfirmationModal}
        setId={setUserId}
        heading="Confirm User Removal"
        message="Are you sure you want to remove this user? This action cannot be undone."
        type="error" // Options: 'success', 'warning', 'error'
      />
    </div>
  );
};

export default Index;
