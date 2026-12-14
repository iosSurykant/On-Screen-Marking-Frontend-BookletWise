import axios from "axios";
import React, { useState, useEffect } from "react";
import { toast } from "react-toastify";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { Loader2, X } from "lucide-react";
import { fetchAllTemplate } from "helper/TemplateHelper";

const SchemaCreateModal = ({ setCreateShowModal, createShowModal }) => {
  const [selectedHiddenPage, setSelectedHiddenPage] = useState("");
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");

  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    totalQuestions: "",
    maxMarks: "",
    minMarks: "",
    graceMarks: "", // NEW
    compulsoryQuestions: "",
    isActive: true,
    status: false,
    numberOfPage: "",
    hiddenPage: [],
    minTime: "",
    maxTime: "",
    perPage: "",
    PageofSupplement: "",
    numberOfSupplement: "",
    templateId: 22378,
    schemaType: "",
    questionNumberType: "",
  });

  const token = localStorage.getItem("token");
  const queryClient = useQueryClient();

  const handleChange = (e) => {
    const { name, value, type } = e.target;

    if (name === "numberOfPage" && value === "") {
      setFormData((prevData) => ({
        ...prevData,
        hiddenPage: [],
      }));
    }

    if (type === "number") {
      const numericValue = value === "" ? "" : Math.max(0, Number(value));

      setFormData((prev) => ({
        ...prev,
        [name]: numericValue,
      }));

      return;
    }

    if (name === "hiddenPage") {
      if (formData?.hiddenPage?.includes(parseInt(value) - 1)) return;

      setFormData((prevData) => ({
        ...prevData,
        [name]: [...prevData.hiddenPage, parseInt(value) - 1],
      }));
    } else {
      setFormData((prevData) => ({
        ...prevData,
        [name]: value,
      }));
    }
  };

  const removeHiddenPageIndex = (index) => {
    setFormData((prev) => ({
      ...prev,
      hiddenPage: prev.hiddenPage.filter((_, i) => i !== index),
    }));
  };

  const createSchemaMutation = useMutation({
    mutationFn: async (data) => {
      const response = await axios.post(
        `${process.env.REACT_APP_API_URL}/api/schemas/create/schema`,
        data,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      return response.data;
    },

    onSuccess: (data) => {
      queryClient.invalidateQueries(["schemas"]);

      toast.success("Schema created successfully!");

      const createdSchemaId = data?.data?._id || data?._id;

      setCreateShowModal(false);

      navigate(`/admin/schema/create/structure/${createdSchemaId}`);
    },

    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to create schema.");
    },
  });

  useEffect(() => {
    const loadTemplates = async () => {
      try {
        const res = await fetchAllTemplate();

        if (res?.body) {
          setTemplates(res.body);
        }
      } catch (error) {
        console.error(error);
        toast.error("Failed to load templates");
      }
    };

    loadTemplates();
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();

    if (
      !formData.name ||
      !formData.maxMarks ||
      !formData.minMarks ||
      formData.graceMarks === "" || // NEW
      !formData.totalQuestions ||
      !formData.compulsoryQuestions ||
      !formData.numberOfPage ||
      formData?.hiddenPage?.length === 0 ||
      !formData?.minTime ||
      !formData?.questionNumberType ||
      !formData?.schemaType ||
      !formData?.maxTime
    ) {
      toast.error("All fields are required.");
      return;
    }

    if (Number(formData?.maxMarks) <= 0) {
      toast.error("Max Marks must be greater than zero.");
      return;
    }

    // NEW: Grace Marks validation
    if (Number(formData?.graceMarks) < 0) {
      toast.error("Grace Marks cannot be negative.");
      return;
    }

    if (
      Number(formData?.minMarks) < 0 ||
      Number(formData?.minMarks) > Number(formData?.maxMarks)
    ) {
      toast.error("Min Marks must be valid and less than Max Marks.");
      return;
    }

    if (Number(formData?.totalQuestions) <= 0) {
      toast.error("Total Questions must be greater than zero.");
      return;
    }

    if (
      Number(formData?.compulsoryQuestions) > Number(formData?.totalQuestions)
    ) {
      toast.error("Compulsory Questions cannot exceed Total Questions.");
      return;
    }

    if (Number(formData?.minTime) <= 0) {
      toast.error("Min Time must be positive.");
      return;
    }

    if (
      formData.numberOfSupplement !== "" &&
      Number(formData.numberOfSupplement) < 0
    ) {
      toast.error("Number of Supplement cannot be negative.");
      return;
    }

    if (
      formData.PageofSupplement !== "" &&
      Number(formData.PageofSupplement) < 0
    ) {
      toast.error("Pages in Supplement cannot be negative.");
      return;
    }

    if (formData?.perPage !== "" && Number(formData?.perPage) <= 0) {
      toast.error("Page Time must be positive.");
      return;
    }

    if (Number(formData?.maxTime) <= 0) {
      toast.error("Max Time must be positive.");
      return;
    }

    createSchemaMutation.mutate(formData);
  };

  const loading = createSchemaMutation.isPending;

  return (
    <AnimatePresence>
      <div
        className={`bg-black/30 fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 ${
          createShowModal ? "block" : "hidden"
        }`}
      >
        {/* Backdrop */}
        <div
          className="bg-black/30 absolute inset-0 backdrop-blur-sm"
          onClick={() => setCreateShowModal(false)}
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.2 }}
          className="
          border-slate-200 dark:border-slate-700 dark:bg-slate-900 relative z-10 flex
          h-[95vh] max-h-[95vh] w-full flex-col overflow-hidden
          rounded-2xl border
          bg-white
          shadow-2xl sm:h-[92vh]
          sm:max-h-[92vh] sm:max-w-2xl
        "
        >
          {/* ================= HEADER ================= */}
          <div
            className="
            flex shrink-0 items-center justify-between
            bg-gradient-to-r from-blue-500 via-purple-500 to-teal-500
            px-4 py-3 sm:px-6 sm:py-4
          "
          >
            <div>
              <h2 className="text-lg font-bold text-white sm:text-2xl">
                Create Schema
              </h2>
              <p className="mt-0.5 text-xs text-white/80 sm:text-sm">
                Enter schema details
              </p>
            </div>

            <motion.button
              type="button"
              onClick={() => setCreateShowModal(false)}
              className="
              flex h-9 w-9 shrink-0 items-center justify-center
              rounded-full bg-white/20
              transition-colors hover:bg-white/30
            "
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <X size={21} className="text-white" />
            </motion.button>
          </div>

          {/* ================= SCROLLABLE FORM ================= */}
          <div className="min-h-0 flex-1 overflow-y-auto">
            <form
              id="create-schema-form"
              onSubmit={handleSubmit}
              className="space-y-4 p-4 sm:space-y-5 sm:p-6"
            >
              {/* Helper class pattern:
                Every row uses grid instead of flex.
                This prevents width/spacing problems.
            */}

              {/* Schema Name + Page Time */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <motion.div>
                  <label
                    htmlFor="name"
                    className="text-slate-700 dark:text-slate-200 mb-1.5 block text-sm font-medium"
                  >
                    Schema Name
                  </label>

                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter schema name"
                    className="
                    border-slate-200 dark:border-slate-700 dark:bg-slate-800 w-full
                    rounded-xl border-2 bg-white px-3 py-2.5
                    text-sm
                    outline-none transition-all focus:border-blue-400
                    focus:ring-2 focus:ring-blue-100
                  "
                  />
                </motion.div>

                <motion.div>
                  <label
                    htmlFor="perPage"
                    className="text-slate-700 dark:text-slate-200 mb-1.5 block text-sm font-medium"
                  >
                    Page Time (in Sec)
                  </label>

                  <input
                    type="number"
                    min="0"
                    id="perPage"
                    name="perPage"
                    value={formData.perPage}
                    placeholder="Per Page Time"
                    onChange={handleChange}
                    className="
                    border-slate-200 dark:border-slate-700 dark:bg-slate-800 w-full
                    rounded-xl border-2 bg-white px-3 py-2.5
                    text-sm
                    outline-none transition-all focus:border-blue-400
                    focus:ring-2 focus:ring-blue-100
                  "
                  />
                </motion.div>
              </div>

              {/* Total Questions + Compulsory Questions */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="totalQuestions"
                    className="text-slate-700 dark:text-slate-200 mb-1.5 block text-sm font-medium"
                  >
                    Total Questions
                  </label>

                  <input
                    type="number"
                    min="0"
                    id="totalQuestions"
                    name="totalQuestions"
                    value={formData.totalQuestions}
                    onChange={handleChange}
                    placeholder="Enter total questions"
                    className="
                    border-slate-200 dark:border-slate-700 dark:bg-slate-800 w-full
                    rounded-xl border-2 bg-white px-3 py-2.5
                    text-sm outline-none focus:border-blue-400
                    focus:ring-2 focus:ring-blue-100
                  "
                  />
                </div>

                <div>
                  <label
                    htmlFor="compulsoryQuestions"
                    className="text-slate-700 dark:text-slate-200 mb-1.5 block text-sm font-medium"
                  >
                    Compulsory Questions
                  </label>

                  <input
                    type="number"
                    min="0"
                    id="compulsoryQuestions"
                    name="compulsoryQuestions"
                    value={formData.compulsoryQuestions}
                    onChange={handleChange}
                    placeholder="Enter compulsory questions"
                    className="
                    border-slate-200 dark:border-slate-700 dark:bg-slate-800 w-full
                    rounded-xl border-2 bg-white px-3 py-2.5
                    text-sm outline-none focus:border-blue-400
                    focus:ring-2 focus:ring-blue-100
                  "
                  />
                </div>
              </div>

              {/* Min Time + Max Time */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="minTime"
                    className="text-slate-700 dark:text-slate-200 mb-1.5 block text-sm font-medium"
                  >
                    Min Time (in minutes)
                  </label>

                  <input
                    type="number"
                    min="0"
                    id="minTime"
                    name="minTime"
                    value={formData.minTime}
                    placeholder="Enter minimum time"
                    onChange={handleChange}
                    className="
                    border-slate-200 dark:border-slate-700 dark:bg-slate-800 w-full
                    rounded-xl border-2 bg-white px-3 py-2.5
                    text-sm outline-none focus:border-blue-400
                    focus:ring-2 focus:ring-blue-100
                  "
                  />
                </div>

                <div>
                  <label
                    htmlFor="maxTime"
                    className="text-slate-700 dark:text-slate-200 mb-1.5 block text-sm font-medium"
                  >
                    Max Time (in minutes)
                  </label>

                  <input
                    type="number"
                    min="0"
                    id="maxTime"
                    name="maxTime"
                    value={formData.maxTime}
                    placeholder="Enter maximum time"
                    onChange={handleChange}
                    className="
                    border-slate-200 dark:border-slate-700 dark:bg-slate-800 w-full
                    rounded-xl border-2 bg-white px-3 py-2.5
                    text-sm outline-none focus:border-blue-400
                    focus:ring-2 focus:ring-blue-100
                  "
                  />
                </div>
              </div>

              {/* Pages + Hidden Pages */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="numberOfPage"
                    className="text-slate-700 dark:text-slate-200 mb-1.5 block text-sm font-medium"
                  >
                    No. of Pages in Booklets
                  </label>

                  <input
                    type="number"
                    min="1"
                    id="numberOfPage"
                    name="numberOfPage"
                    value={formData.numberOfPage}
                    onChange={handleChange}
                    placeholder="Enter number of pages"
                    className="
                    border-slate-200 dark:border-slate-700 dark:bg-slate-800 w-full
                    rounded-xl border-2 bg-white px-3 py-2.5
                    text-sm outline-none focus:border-blue-400
                    focus:ring-2 focus:ring-blue-100
                  "
                  />
                </div>

                <div>
                  <label
                    htmlFor="hiddenPage"
                    className="text-slate-700 dark:text-slate-200 mb-1.5 block text-sm font-medium"
                  >
                    Hidden Pages
                  </label>

                  <select
                    id="hiddenPage"
                    value={selectedHiddenPage}
                    disabled={!formData.numberOfPage}
                    onChange={(e) => {
                      const value = Number(e.target.value) - 1;

                      if (!formData.hiddenPage.includes(value)) {
                        setFormData((prev) => ({
                          ...prev,
                          hiddenPage: [...prev.hiddenPage, value],
                        }));
                      }

                      setSelectedHiddenPage("");
                    }}
                    className="
                    border-slate-200 disabled:bg-slate-100 dark:border-slate-700 dark:bg-slate-800
                    w-full rounded-xl border-2 bg-white px-3
                    py-2.5 text-sm outline-none
                    focus:border-blue-400 focus:ring-2
                    focus:ring-blue-100 disabled:cursor-not-allowed
                  "
                  >
                    <option value="">Select Hidden Pages</option>

                    {Array.from(
                      { length: Number(formData?.numberOfPage) || 0 },
                      (_, index) => (
                        <option key={index + 1} value={index + 1}>
                          Page {index + 1}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              {/* Selected Hidden Pages */}
              {formData?.hiddenPage?.length > 0 && (
                <div>
                  <label className="text-slate-700 dark:text-slate-200 mb-1.5 block text-sm font-medium">
                    Selected Hidden Pages
                  </label>

                  <div className="border-slate-200 dark:border-slate-700 max-h-24 overflow-y-auto rounded-xl border p-2">
                    <div className="flex flex-wrap gap-2">
                      {formData.hiddenPage.map((item, index) => (
                        <button
                          type="button"
                          key={index}
                          onClick={() => removeHiddenPageIndex(index)}
                          className="
                          flex items-center gap-1 rounded-lg
                          bg-green-700 px-3 py-1.5 text-sm
                          font-medium text-white
                          transition hover:bg-red-500
                        "
                          title="Click to remove"
                        >
                          <span>Page {parseInt(item) + 1}</span>
                          <X size={14} />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Supplement */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="numberOfSupplement"
                    className="text-slate-700 dark:text-slate-200 mb-1.5 block text-sm font-medium"
                  >
                    No. of Supplement
                  </label>

                  <input
                    type="number"
                    min="0"
                    id="numberOfSupplement"
                    name="numberOfSupplement"
                    value={formData.numberOfSupplement}
                    onChange={handleChange}
                    placeholder="Enter number"
                    className="
                    border-slate-200 dark:border-slate-700 dark:bg-slate-800 w-full
                    rounded-xl border-2 bg-white px-3 py-2.5
                    text-sm outline-none focus:border-blue-400
                    focus:ring-2 focus:ring-blue-100
                  "
                  />
                </div>

                <div>
                  <label
                    htmlFor="PageofSupplement"
                    className="text-slate-700 dark:text-slate-200 mb-1.5 block text-sm font-medium"
                  >
                    Pages in Supplement
                  </label>

                  <input
                    type="number"
                    min="0"
                    id="PageofSupplement"
                    name="PageofSupplement"
                    value={formData.PageofSupplement}
                    onChange={handleChange}
                    placeholder="Enter pages"
                    className="
                    border-slate-200 dark:border-slate-700 dark:bg-slate-800 w-full
                    rounded-xl border-2 bg-white px-3 py-2.5
                    text-sm outline-none focus:border-blue-400
                    focus:ring-2 focus:ring-blue-100
                  "
                  />
                </div>
              </div>

              {/* Min Marks + Max Marks */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="minMarks"
                    className="text-slate-700 dark:text-slate-200 mb-1.5 block text-sm font-medium"
                  >
                    Min Marks
                  </label>

                  <input
                    type="number"
                    min="0"
                    id="minMarks"
                    name="minMarks"
                    value={formData.minMarks}
                    onChange={handleChange}
                    placeholder="Enter minimum marks"
                    className="
                    border-slate-200 dark:border-slate-700 dark:bg-slate-800 w-full
                    rounded-xl border-2 bg-white px-3 py-2.5
                    text-sm outline-none focus:border-blue-400
                    focus:ring-2 focus:ring-blue-100
                  "
                  />
                </div>

                <div>
                  <label
                    htmlFor="maxMarks"
                    className="text-slate-700 dark:text-slate-200 mb-1.5 block text-sm font-medium"
                  >
                    Max Marks
                  </label>

                  <input
                    type="number"
                    min="0"
                    id="maxMarks"
                    name="maxMarks"
                    value={formData.maxMarks}
                    onChange={handleChange}
                    placeholder="Enter maximum marks"
                    className="
                    border-slate-200 dark:border-slate-700 dark:bg-slate-800 w-full
                    rounded-xl border-2 bg-white px-3 py-2.5
                    text-sm outline-none focus:border-blue-400
                    focus:ring-2 focus:ring-blue-100
                  "
                  />
                </div>
              </div>

              {/* Grace Marks + Template */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="graceMarks"
                    className="text-slate-700 dark:text-slate-200 mb-1.5 block text-sm font-medium"
                  >
                    Grace Marks
                  </label>

                  <input
                    type="number"
                    min="0"
                    id="graceMarks"
                    name="graceMarks"
                    value={formData.graceMarks}
                    placeholder="Enter grace marks"
                    onChange={handleChange}
                    className="
                    border-slate-200 dark:border-slate-700 dark:bg-slate-800 w-full
                    rounded-xl border-2 bg-white px-3 py-2.5
                    text-sm outline-none focus:border-blue-400
                    focus:ring-2 focus:ring-blue-100
                  "
                  />
                </div>

                <div>
                  <label
                    htmlFor="template"
                    className="text-slate-700 dark:text-slate-200 mb-1.5 block text-sm font-medium"
                  >
                    Select Template
                  </label>

                  <select
                    id="template"
                    value={selectedTemplate}
                    onChange={(e) => {
                      const value = Number(e.target.value);

                      setSelectedTemplate(value);

                      setFormData((prev) => ({
                        ...prev,
                        templateId: value,
                      }));
                    }}
                    className="
                    border-slate-200 dark:border-slate-700 dark:bg-slate-800 w-full
                    rounded-xl border-2 bg-white px-3 py-2.5
                    text-sm outline-none focus:border-blue-400
                    focus:ring-2 focus:ring-blue-100
                  "
                  >
                    <option value="">Select Template</option>

                    {templates.map((temp) => (
                      <option key={temp.id} value={temp.id}>
                        {temp.fileName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Schema Type + Question Number Type */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="schemaType"
                    className="text-slate-700 dark:text-slate-200 mb-1.5 block text-sm font-medium"
                  >
                    Schema Type
                  </label>

                  <select
                    id="schemaType"
                    name="schemaType"
                    value={formData.schemaType}
                    onChange={handleChange}
                    className="
                    border-slate-200 dark:border-slate-700 dark:bg-slate-800 w-full
                    rounded-xl border-2 bg-white px-3 py-2.5
                    text-sm outline-none focus:border-blue-400
                    focus:ring-2 focus:ring-blue-100
                  "
                  >
                    <option value="">Select Schema Type</option>
                    <option value="question_wise">Question Wise</option>
                    <option value="booklet_wise">Booklet Wise</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="questionNumberType"
                    className="text-slate-700 dark:text-slate-200 mb-1.5 block text-sm font-medium"
                  >
                    Question Number Type
                  </label>

                  <select
                    id="questionNumberType"
                    name="questionNumberType"
                    value={formData.questionNumberType}
                    onChange={handleChange}
                    className="
                    border-slate-200 dark:border-slate-700 dark:bg-slate-800 w-full
                    rounded-xl border-2 bg-white px-3 py-2.5
                    text-sm outline-none focus:border-blue-400
                    focus:ring-2 focus:ring-blue-100
                  "
                  >
                    <option value="">Select Question Number Type</option>
                    <option value="numeric">Numeric</option>
                    <option value="alphabetical">Alphabetical</option>
                  </select>
                </div>
              </div>
            </form>
          </div>

          {/* ================= FIXED FOOTER ================= */}
          <div
            className="
            border-slate-200 dark:border-slate-700 dark:bg-slate-900 shrink-0
            border-t bg-white px-4 py-3
            sm:px-6 sm:py-4
          "
          >
            <motion.button
              form="create-schema-form"
              type="submit"
              disabled={loading}
              className="
              w-full rounded-xl
              bg-gradient-to-r from-blue-500 via-purple-500 to-teal-500
              py-3 text-sm font-semibold text-white
              shadow-lg transition-all duration-300
              hover:shadow-xl
              disabled:cursor-not-allowed disabled:opacity-70
              sm:py-3.5 sm:text-base
            "
              whileTap={{ scale: 0.98 }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <Loader2 className="animate-spin" size={20} />
                  Creating Schema...
                </span>
              ) : (
                "Create Schema"
              )}
            </motion.button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default SchemaCreateModal;
