import React, { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

function getProbabilityColor(probability) {
  if (probability >= 75) {
    return "bg-emerald-500/20 border-emerald-500 text-emerald-200";
  }
  if (probability <= 40) {
    return "bg-rose-500/20 border-rose-500 text-rose-100";
  }
  return "bg-amber-500/20 border-amber-400 text-amber-100";
}

function formatDate(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString();
}

export default function App() {
  const [form, setForm] = useState({
    studentName: "",
    teacherName: "",
    attendance: "",
    studyHours: "",
    internalScore: "",
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [prediction, setPrediction] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [apiError, setApiError] = useState("");
  const [selectedPredictionId, setSelectedPredictionId] = useState(null);
  const [feedbackDraft, setFeedbackDraft] = useState("");
  const [savingFeedback, setSavingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState("");
  const [role, setRole] = useState("Student"); // Student | Teacher
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [eventApiError, setEventApiError] = useState("");
  const [announcementForm, setAnnouncementForm] = useState({
    title: "",
    category: "Lecture",
    date: "",
    content: "",
  });
  const [announcementError, setAnnouncementError] = useState("");
  const [announcementSaving, setAnnouncementSaving] = useState(false);

  useEffect(() => {
    fetchHistory();
    fetchEvents();
  }, []);

  function validate(values) {
    const e = {};

    if (!values.studentName?.trim()) {
      e.studentName = "Student name is required";
    }

    if (!values.teacherName?.trim()) {
      e.teacherName = "Teacher name is required";
    }

    const attendance = Number(values.attendance);
    const studyHours = Number(values.studyHours);
    const internalScore = Number(values.internalScore);

    if (Number.isNaN(attendance) || values.attendance === "") {
      e.attendance = "Required";
    } else if (attendance < 0 || attendance > 100) {
      e.attendance = "Must be between 0 and 100";
    }

    if (Number.isNaN(studyHours) || values.studyHours === "") {
      e.studyHours = "Required";
    } else if (studyHours < 0 || studyHours > 16) {
      e.studyHours = "Must be between 0 and 16 hours/day";
    }

    if (Number.isNaN(internalScore) || values.internalScore === "") {
      e.internalScore = "Required";
    } else if (internalScore < 0 || internalScore > 100) {
      e.internalScore = "Must be between 0 and 100";
    }

    return e;
  }

  async function fetchHistory() {
    try {
      setLoadingHistory(true);
      setApiError("");
      const res = await fetch(`${API_BASE_URL}/api/history`);
      if (!res.ok) {
        throw new Error("Failed to fetch history");
      }
      const data = await res.json();
      setHistory(data.history || []);
    } catch (err) {
      console.error(err);
      setApiError("Unable to load prediction history.");
    } finally {
      setLoadingHistory(false);
    }
  }

  async function fetchEvents() {
    try {
      setLoadingEvents(true);
      setEventApiError("");
      const res = await fetch(`${API_BASE_URL}/api/events`);
      if (!res.ok) {
        throw new Error("Failed to fetch events");
      }
      const data = await res.json();
      setEvents(data.events || []);
    } catch (err) {
      console.error(err);
      setEventApiError("Unable to load events.");
    } finally {
      setLoadingEvents(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    setIsSubmitting(true);
    setApiError("");
    try {
      const res = await fetch(`${API_BASE_URL}/api/predict`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          studentName: form.studentName.trim(),
          teacherName: form.teacherName.trim(),
          attendance: Number(form.attendance),
          studyHours: Number(form.studyHours),
          internalScore: Number(form.internalScore),
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Prediction failed");
      }

      const data = await res.json();
      const p = data.prediction;
      setPrediction(p);
      setHistory((prev) => [p, ...prev].slice(0, 50));
      setSelectedPredictionId(p.id);
      setFeedbackDraft(p.feedback || "");
    } catch (err) {
      console.error(err);
      setApiError(err.message || "Prediction failed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function handleSelectPrediction(row) {
    setSelectedPredictionId(row.id);
    setFeedbackDraft(row.feedback || "");
    setFeedbackError("");
  }

  async function handleSaveFeedback() {
    if (!selectedPredictionId) return;
    setSavingFeedback(true);
    setFeedbackError("");
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/predictions/${selectedPredictionId}/feedback`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ feedback: feedbackDraft.trim() || null }),
        }
      );

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to save feedback");
      }

      const data = await res.json();
      const updated = data.prediction;

      setHistory((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row))
      );
      setPrediction((prev) =>
        prev && prev.id === updated.id ? updated : prev
      );
    } catch (err) {
      console.error(err);
      setFeedbackError(err.message || "Failed to save feedback.");
    } finally {
      setSavingFeedback(false);
    }
  }

  function handleRoleChange(nextRole) {
    setRole(nextRole);
  }

  function handleAnnouncementChange(e) {
    const { name, value } = e.target;
    setAnnouncementForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function handleAnnouncementSubmit(e) {
    e.preventDefault();
    setAnnouncementError("");
    if (!announcementForm.title.trim()) {
      setAnnouncementError("Title is required");
      return;
    }
    setAnnouncementSaving(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/teacher/announcements`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: announcementForm.title.trim(),
          category: announcementForm.category,
          content: announcementForm.content.trim() || null,
          audienceRole: "Student",
          eventDate: announcementForm.date || null,
          createdBy: form.teacherName || "Teacher",
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to post announcement");
      }

      const data = await res.json();
      const newEvent = data.event;

      setEvents((prev) => [newEvent, ...prev]);
      setAnnouncementForm({
        title: "",
        category: "Lecture",
        date: "",
        content: "",
      });
    } catch (err) {
      console.error(err);
      setAnnouncementError(err.message || "Failed to post announcement.");
    } finally {
      setAnnouncementSaving(false);
    }
  }

  const latestAttendance = prediction
    ? Number(prediction.attendance)
    : history.length > 0
    ? Number(history[0].attendance)
    : 0;

  const subjectMarksData = [
    { subject: "Math", score: 78 },
    { subject: "Science", score: 85 },
    { subject: "English", score: 72 },
    { subject: "History", score: 88 },
    { subject: "CS", score: 91 },
  ];

  const attendanceChartData = [
    { name: "Present", value: latestAttendance || 0 },
    { name: "Absent", value: Math.max(0, 100 - (latestAttendance || 0)) },
  ];

  const overallProbability = prediction
    ? Number(prediction.successProbability)
    : history.length > 0
    ? Number(history[0].successProbability)
    : null;

  let trackStatusLabel = "No data yet";
  let trackStatusColor = "text-slate-300";
  if (overallProbability != null) {
    if (overallProbability >= 75) {
      trackStatusLabel = "On Track";
      trackStatusColor = "text-emerald-400";
    } else if (overallProbability >= 50) {
      trackStatusLabel = "Needs Improvement";
      trackStatusColor = "text-amber-400";
    } else {
      trackStatusLabel = "At Risk";
      trackStatusColor = "text-rose-400";
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-800 bg-slate-950/80 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary-600 flex items-center justify-center text-xs font-bold">
              ET
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-slate-50">
                EduTrack
              </p>
              <p className="text-[11px] text-slate-400">
                Student Performance & Teacher Portal
              </p>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-300">
            <a href="#dashboard" className="hover:text-primary-300">
              Dashboard
            </a>
            <a href="#quizzes" className="hover:text-primary-300">
              Quizzes
            </a>
            <a href="#events" className="hover:text-primary-300">
              Events
            </a>
            <div className="h-6 w-px bg-slate-700" />
            <div className="flex items-center gap-1 rounded-full bg-slate-900/80 border border-slate-700 p-1 text-[11px]">
              <button
                type="button"
                onClick={() => handleRoleChange("Student")}
                className={`px-2 py-0.5 rounded-full ${
                  role === "Student" ? "bg-primary-600 text-white" : "text-slate-300"
                }`}
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => handleRoleChange("Teacher")}
                className={`px-2 py-0.5 rounded-full ${
                  role === "Teacher" ? "bg-primary-600 text-white" : "text-slate-300"
                }`}
              >
                Teacher
              </button>
            </div>
          </nav>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-8">
        <section id="dashboard">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-50">
                Student Performance Dashboard
              </h1>
              <p className="text-slate-400 text-sm mt-1">
                Predict success, monitor trends, and coordinate between students and teachers.
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className="inline-flex items-center rounded-full bg-primary-500/10 px-3 py-1 text-xs font-medium text-primary-200 border border-primary-500/40">
                Live &middot; Powered by Linear Regression
              </span>
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span className="hidden sm:inline">Current role:</span>
                <span className="font-semibold text-slate-100">{role}</span>
              </div>
            </div>
          </div>

          <main className="grid gap-6 lg:grid-cols-3">
          <section className="lg:col-span-1">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 backdrop-blur shadow-xl shadow-slate-950/60 p-6">
              <h2 className="text-lg font-semibold text-slate-100 mb-4">
                Student Snapshot
              </h2>
              <form className="space-y-4" onSubmit={handleSubmit} noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="studentName"
                      className="block text-xs font-medium text-slate-300 mb-1"
                    >
                      Student Name
                    </label>
                    <input
                      id="studentName"
                      name="studentName"
                      type="text"
                      value={form.studentName}
                      onChange={handleChange}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-slate-50 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="e.g. Ananya Rao"
                    />
                    {errors.studentName && (
                      <p className="mt-1 text-xs text-rose-400">
                        {errors.studentName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="teacherName"
                      className="block text-xs font-medium text-slate-300 mb-1"
                    >
                      Teacher
                    </label>
                    <input
                      id="teacherName"
                      name="teacherName"
                      type="text"
                      value={form.teacherName}
                      onChange={handleChange}
                      className="w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-slate-50 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="e.g. Mr. Sharma"
                    />
                    {errors.teacherName && (
                      <p className="mt-1 text-xs text-rose-400">
                        {errors.teacherName}
                      </p>
                    )}
                  </div>
                </div>
                <div>
                  <label
                    htmlFor="attendance"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Attendance (%)
                  </label>
                  <input
                    id="attendance"
                    name="attendance"
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={form.attendance}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-slate-50 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="e.g. 92"
                  />
                  {errors.attendance && (
                    <p className="mt-1 text-xs text-rose-400">
                      {errors.attendance}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="studyHours"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Study Hours / Day
                  </label>
                  <input
                    id="studyHours"
                    name="studyHours"
                    type="number"
                    step="0.1"
                    min="0"
                    max="16"
                    value={form.studyHours}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-slate-50 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="e.g. 3.5"
                  />
                  {errors.studyHours && (
                    <p className="mt-1 text-xs text-rose-400">
                      {errors.studyHours}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="internalScore"
                    className="block text-xs font-medium text-slate-300 mb-1"
                  >
                    Internal Test Score (%)
                  </label>
                  <input
                    id="internalScore"
                    name="internalScore"
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    value={form.internalScore}
                    onChange={handleChange}
                    className="w-full rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-sm text-slate-50 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="e.g. 78"
                  />
                  {errors.internalScore && (
                    <p className="mt-1 text-xs text-rose-400">
                      {errors.internalScore}
                    </p>
                  )}
                </div>

                {apiError && (
                  <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/40 rounded-md px-3 py-2">
                    {apiError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full inline-flex justify-center items-center rounded-lg bg-primary-600 hover:bg-primary-700 disabled:opacity-60 disabled:cursor-not-allowed text-sm font-medium text-white px-4 py-2.5 shadow-lg shadow-primary-900/40 transition-colors"
                >
                  {isSubmitting ? "Predicting..." : "Predict Success Probability"}
                </button>

                <p className="text-[11px] text-slate-500">
                  This tool provides an indicative probability based on attendance, study
                  discipline, and internal assessments. It is not a replacement for
                  academic counselling.
                </p>
              </form>
            </div>
          </section>

          <section className="lg:col-span-2 space-y-6">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 backdrop-blur shadow-xl shadow-slate-950/60 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-100">
                    Prediction & Teacher Notes
                  </h2>
                  <p className="text-xs text-slate-400">
                    Dynamic color feedback for quick risk assessment.
                  </p>
                </div>
              </div>

              {prediction ? (
                <div
                  className={`rounded-xl border px-5 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4 ${getProbabilityColor(
                    Number(prediction.successProbability || 0)
                  )}`}
                >
                  <div className="space-y-3">
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-300/80">
                      Success Probability
                    </p>
                    <p className="text-4xl font-semibold mt-1">
                      {Number(prediction.successProbability).toFixed(2)}%
                    </p>
                    <p className="text-xs text-slate-200/80 mt-2">
                      Based on attendance, average daily study hours, and internal test
                      performance.
                    </p>
                    {(prediction.studentName || prediction.teacherName) && (
                      <div className="flex flex-wrap gap-2 text-[11px] text-slate-300">
                        {prediction.studentName && (
                          <span className="inline-flex items-center rounded-full bg-slate-900/80 border border-slate-700 px-2 py-1">
                            Student:{" "}
                            <span className="ml-1 font-medium">
                              {prediction.studentName}
                            </span>
                          </span>
                        )}
                        {prediction.teacherName && (
                          <span className="inline-flex items-center rounded-full bg-slate-900/80 border border-slate-700 px-2 py-1">
                            Teacher:{" "}
                            <span className="ml-1 font-medium">
                              {prediction.teacherName}
                            </span>
                          </span>
                        )}
                      </div>
                    )}
                    {prediction.feedback && (
                      <div className="mt-2 rounded-lg bg-slate-900/80 border border-slate-700 px-3 py-2">
                        <p className="text-[11px] uppercase tracking-[0.16em] text-slate-400 mb-1">
                          Teacher Feedback
                        </p>
                        <p className="text-xs text-slate-100 whitespace-pre-line">
                          {prediction.feedback}
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-4 text-xs">
                    <MetricPill
                      label="Attendance"
                      value={`${Number(prediction.attendance).toFixed(1)}%`}
                    />
                    <MetricPill
                      label="Study Hours / Day"
                      value={Number(prediction.studyHours).toFixed(1)}
                    />
                    <MetricPill
                      label="Internal Score"
                      value={`${Number(prediction.internalScore).toFixed(1)}%`}
                    />
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/40 px-5 py-8 text-center text-slate-500 text-sm">
                  Submit the form on the left to see a prediction card here.
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/70 backdrop-blur shadow-xl shadow-slate-950/60 p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-100">
                    Class Monitoring
                  </h2>
                  <p className="text-xs text-slate-400">
                    Track students, attendance, and outcomes with teacher notes.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={fetchHistory}
                  disabled={loadingHistory}
                  className="inline-flex items-center rounded-md border border-slate-700 bg-slate-900/60 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {loadingHistory ? "Refreshing..." : "Refresh"}
                </button>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="min-w-full divide-y divide-slate-800 text-xs">
                  <thead className="bg-slate-900/80">
                    <tr>
                      <Th>Created</Th>
                      <Th>Student</Th>
                      <Th>Teacher</Th>
                      <Th>Attendance</Th>
                      <Th>Study Hrs</Th>
                      <Th>Internal</Th>
                      <Th>Success Prob.</Th>
                      <Th>Feedback</Th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800 bg-slate-950/40">
                    {history.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-6 text-center text-slate-500"
                        >
                          No predictions yet. Run your first prediction to see data here.
                        </td>
                      </tr>
                    ) : (
                      history.map((row) => (
                        <tr key={row.id}>
                          <Td>
                            <button
                              type="button"
                              onClick={() => handleSelectPrediction(row)}
                              className={`text-left hover:text-primary-300 ${
                                selectedPredictionId === row.id
                                  ? "text-primary-300 font-semibold"
                                  : ""
                              }`}
                            >
                              {formatDate(row.createdAt)}
                            </button>
                          </Td>
                          <Td>{row.studentName || "-"}</Td>
                          <Td>{row.teacherName || "-"}</Td>
                          <Td>{Number(row.attendance).toFixed(1)}%</Td>
                          <Td>{Number(row.studyHours).toFixed(1)}</Td>
                          <Td>{Number(row.internalScore).toFixed(1)}%</Td>
                          <Td>
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/80 px-2.5 py-1 text-[11px]">
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  Number(row.successProbability) >= 75
                                    ? "bg-emerald-400"
                                    : Number(row.successProbability) <= 40
                                    ? "bg-rose-400"
                                    : "bg-amber-300"
                                }`}
                              ></span>
                              {Number(row.successProbability).toFixed(2)}%
                            </span>
                          </Td>
                          <Td className="max-w-xs">
                            <span className="line-clamp-2 text-[11px] text-slate-300">
                              {row.feedback || (
                                <span className="italic text-slate-500">
                                  No feedback
                                </span>
                              )}
                            </span>
                          </Td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
                <h3 className="text-sm font-medium text-slate-100 mb-2">
                  Teacher Feedback Workspace
                </h3>
                {selectedPredictionId ? (
                  <>
                    <p className="text-[11px] text-slate-400 mb-2">
                      Add or update qualitative feedback for the selected prediction. This
                      helps contextualise attendance, effort, and scores.
                    </p>
                    <textarea
                      rows={3}
                      value={feedbackDraft}
                      onChange={(e) => setFeedbackDraft(e.target.value)}
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="e.g. Needs to improve consistency in assignments despite good attendance."
                    />
                    {feedbackError && (
                      <p className="mt-1 text-xs text-rose-400">{feedbackError}</p>
                    )}
                    <div className="mt-3 flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={handleSaveFeedback}
                        disabled={savingFeedback}
                        className="inline-flex items-center rounded-md bg-primary-600 hover:bg-primary-700 disabled:opacity-60 disabled:cursor-not-allowed px-3 py-1.5 text-xs font-medium text-white"
                      >
                        {savingFeedback ? "Saving..." : "Save Feedback"}
                      </button>
                    </div>
                  </>
                ) : (
                  <p className="text-xs text-slate-500">
                    Select a row above to start writing feedback for that student.
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-2">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-100">
                    Subject-wise Marks
                  </h2>
                  <span className="text-[11px] text-slate-400">Demo data</span>
                </div>
                <div className="h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={subjectMarksData}>
                      <XAxis dataKey="subject" stroke="#cbd5f5" />
                      <YAxis stroke="#cbd5f5" />
                      <Tooltip
                        cursor={{ fill: "rgba(15,23,42,0.7)" }}
                        contentStyle={{
                          backgroundColor: "#020617",
                          borderColor: "#1e293b",
                          borderRadius: "0.5rem",
                        }}
                      />
                      <Bar dataKey="score" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-100">
                      Attendance & Track Status
                    </h2>
                    <p className="text-xs text-slate-400">
                      Overall attendance drives success probability.
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="h-32 w-32">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={attendanceChartData}
                          dataKey="value"
                          innerRadius={40}
                          outerRadius={60}
                          startAngle={90}
                          endAngle={-270}
                          stroke="none"
                        >
                          {attendanceChartData.map((entry, index) => (
                            <Cell
                              key={entry.name}
                              fill={index === 0 ? "#22c55e" : "#1e293b"}
                            />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-2">
                    <p className="text-sm text-slate-300">
                      Overall attendance:{" "}
                      <span className="font-semibold text-slate-50">
                        {latestAttendance.toFixed(1)}%
                      </span>
                    </p>
                    <p className="text-sm text-slate-300">
                      Track status:{" "}
                      <span className={`font-semibold ${trackStatusColor}`}>
                        {trackStatusLabel}
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Status is derived from the latest success probability prediction.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </main>
        </section>

        <section
          id="quizzes"
          className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-6"
        >
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <h2 className="text-lg font-semibold text-slate-100 mb-3">
              Quick Quiz
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Test core concepts in under a minute. Instant scoring for students.
            </p>
            <QuickQuiz />
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <h2 className="text-lg font-semibold text-slate-100 mb-3">
              Reminders
            </h2>
            <p className="text-xs text-slate-400 mb-4">
              Upcoming assignments and important to-dos.
            </p>
            <RemindersList events={events} />
          </div>
        </section>

        <section
          id="events"
          className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,1.4fr)] gap-6"
        >
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-100">
                  Events & Announcements
                </h2>
                <p className="text-xs text-slate-400">
                  Lectures, workshops, and assignment deadlines.
                </p>
              </div>
              <button
                type="button"
                onClick={fetchEvents}
                disabled={loadingEvents}
                className="inline-flex items-center rounded-md border border-slate-700 bg-slate-900/60 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loadingEvents ? "Refreshing..." : "Refresh"}
              </button>
            </div>
            {eventApiError && (
              <p className="text-xs text-rose-400 mb-2">{eventApiError}</p>
            )}
            <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
              {events.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No events yet. Teachers can post announcements that will appear here.
                </p>
              ) : (
                events.map((event) => (
                  <article
                    key={event.id}
                    className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center rounded-full bg-slate-900/80 border border-slate-700 px-2 py-0.5 text-[10px] uppercase tracking-[0.16em] text-slate-300">
                          {event.eventType || "Announcement"}
                        </span>
                        <h3 className="text-sm font-semibold text-slate-100">
                          {event.title}
                        </h3>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {event.eventDate ? formatDate(event.eventDate) : ""}
                      </span>
                    </div>
                    {event.description && (
                      <p className="mt-1 text-xs text-slate-300">
                        {event.description}
                      </p>
                    )}
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                      <span>
                        Audience: {event.audienceRole || "Student"}
                      </span>
                      {event.createdBy && <span>By {event.createdBy}</span>}
                    </div>
                  </article>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-100">
                  Teacher Portal
                </h2>
                <p className="text-xs text-slate-400">
                  Post announcements that students will see in their Events feed.
                </p>
              </div>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                Role switcher: top right
              </span>
            </div>
            {role !== "Teacher" && (
              <p className="text-[11px] text-amber-300 mb-2">
                Switch to the Teacher role in the top navigation to post announcements.
              </p>
            )}
            <form
              className="space-y-3 mt-2 opacity-100"
              onSubmit={handleAnnouncementSubmit}
            >
              <div className="space-y-2">
                <label
                  htmlFor="announcementTitle"
                  className="block text-xs font-medium text-slate-300"
                >
                  Title
                </label>
                <input
                  id="announcementTitle"
                  name="title"
                  type="text"
                  value={announcementForm.title}
                  onChange={handleAnnouncementChange}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="e.g. Midterm Revision Workshop"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="category"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Category
                  </label>
                  <select
                    id="category"
                    name="category"
                    value={announcementForm.category}
                    onChange={handleAnnouncementChange}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option>Lecture</option>
                    <option>Workshop</option>
                    <option>Assignment</option>
                    <option>General</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="date"
                    className="block text-xs font-medium text-slate-300"
                  >
                    Date & Time
                  </label>
                  <input
                    id="date"
                    name="date"
                    type="datetime-local"
                    value={announcementForm.date}
                    onChange={handleAnnouncementChange}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label
                  htmlFor="content"
                  className="block text-xs font-medium text-slate-300"
                >
                  Details
                </label>
                <textarea
                  id="content"
                  name="content"
                  rows={3}
                  value={announcementForm.content}
                  onChange={handleAnnouncementChange}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-50 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="e.g. Covering Units 1–3. Bring previous question papers."
                />
              </div>
              {announcementError && (
                <p className="text-xs text-rose-400">{announcementError}</p>
              )}
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={announcementSaving || role !== "Teacher"}
                  className="inline-flex items-center rounded-md bg-primary-600 hover:bg-primary-700 disabled:opacity-60 disabled:cursor-not-allowed px-3 py-1.5 text-xs font-medium text-white"
                >
                  {announcementSaving ? "Posting..." : "Post Announcement"}
                </button>
              </div>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}

function Th({ children }) {
  return (
    <th className="px-3 py-2 text-left text-[11px] font-medium uppercase tracking-[0.16em] text-slate-400">
      {children}
    </th>
  );
}

function Td({ children }) {
  return (
    <td className="px-3 py-2 whitespace-nowrap text-slate-200/90 text-[13px]">
      {children}
    </td>
  );
}

function MetricPill({ label, value }) {
  return (
    <div className="rounded-lg bg-slate-900/80 border border-slate-700 px-3 py-2">
      <p className="text-[10px] uppercase tracking-[0.16em] text-slate-400">
        {label}
      </p>
      <p className="text-sm font-semibold text-slate-100 mt-1">{value}</p>
    </div>
  );
}

function QuickQuiz() {
  const questions = [
    {
      id: 1,
      question: "Which factor has the highest weight in the success prediction model?",
      options: [
        "Attendance",
        "Study Hours",
        "Internal Test Scores",
        "All are equal",
      ],
      correctIndex: 0,
    },
    {
      id: 2,
      question: "What is a good strategy to improve performance quickly?",
      options: [
        "Skip classes and only study before exams",
        "Maintain attendance and study consistently",
        "Only focus on internal tests",
        "Ignore feedback from teachers",
      ],
      correctIndex: 1,
    },
    {
      id: 3,
      question: "If your success probability is 'At Risk', what should you do first?",
      options: [
        "Stop studying altogether",
        "Talk to your teacher and make a plan",
        "Drop the course immediately",
        "Only increase study hours the day before exams",
      ],
      correctIndex: 1,
    },
  ];

  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);

  function handleChange(id, index) {
    setAnswers((prev) => ({
      ...prev,
      [id]: index,
    }));
  }

  function handleSubmit(e) {
    e.preventDefault();
    let s = 0;
    questions.forEach((q) => {
      if (answers[q.id] === q.correctIndex) s += 1;
    });
    setScore(s);
    setSubmitted(true);
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      {questions.map((q) => (
        <div key={q.id} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
          <p className="text-xs font-medium text-slate-100 mb-2">
            Q{q.id}. {q.question}
          </p>
          <div className="space-y-1 text-[13px] text-slate-200">
            {q.options.map((opt, index) => (
              <label key={index} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name={`q-${q.id}`}
                  className="h-3 w-3 text-primary-500"
                  checked={answers[q.id] === index}
                  onChange={() => handleChange(q.id, index)}
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        </div>
      ))}
      <button
        type="submit"
        className="inline-flex items-center rounded-md bg-primary-600 hover:bg-primary-700 px-4 py-1.5 text-xs font-medium text-white"
      >
        Submit Quiz
      </button>
      {submitted && (
        <p className="text-xs text-slate-200 mt-2">
          You scored{" "}
          <span className="font-semibold text-primary-300">
            {score}/{questions.length}
          </span>
          . Keep practicing!
        </p>
      )}
    </form>
  );
}

function RemindersList({ events }) {
  const assignmentEvents = (events || []).filter(
    (e) => (e.eventType || "").toLowerCase() === "assignment"
  );

  const staticReminders = [
    {
      title: "Complete weekly practice set",
      due: "Tomorrow",
    },
    {
      title: "Revise Unit 2 notes",
      due: "In 3 days",
    },
    {
      title: "Prepare questions for mentor session",
      due: "This weekend",
    },
  ];

  return (
    <div className="space-y-2 text-xs text-slate-200">
      {assignmentEvents.map((e) => (
        <div
          key={e.id}
          className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
        >
          <p className="font-medium text-slate-100">{e.title}</p>
          <p className="text-[11px] text-slate-400">
            {e.eventDate ? `Due: ${formatDate(e.eventDate)}` : "Assignment"}
          </p>
        </div>
      ))}
      {staticReminders.map((r, idx) => (
        <div
          key={`static-${idx}`}
          className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2"
        >
          <p className="font-medium text-slate-100">{r.title}</p>
          <p className="text-[11px] text-slate-400">Due: {r.due}</p>
        </div>
      ))}
    </div>
  );
}

