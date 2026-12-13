import React, { useState, useEffect, useMemo } from "react";
import {
  Star, Check, TrendingUp, Award, Plus, Edit2, Trash2, Eye, Download,
  Search, Filter, AlertCircle, RefreshCw, BarChart2, Calendar, User,
  ShieldCheck, Users, BookOpen, Clock, CheckCircle2, XCircle, LayoutGrid,
  List, Sparkles, Building2
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell
} from "recharts";
import { C } from "../constants/theme";
import { statusTone, exportToCSV } from "../utils/helpers";
import {
  Card, PageHeader, StatCard, Table, Modal, Avatar, Pill, Button, Input, Select, EmptyState
} from "../components/ui";
import {
  fetchPerformanceReviews,
  createPerformanceReview,
  updatePerformanceReview,
  deletePerformanceReview,
  completePerformanceReview,
  fetchTrainings,
  createTraining,
  deleteTraining,
} from "../api/performanceApi";
import { fetchEmployees } from "../api/employeesApi";

// ── Rating Tier Definitions ──────────────────────────────────────────────────
export const RATING_TIERS = {
  5: { label: "Exceptional",            tone: "teal",  color: "#0F766E", desc: "Consistently exceeds expectations; role model for excellence." },
  4: { label: "Exceeds Expectations",  tone: "blue",  color: "#2563EB", desc: "Frequently delivers high-quality output beyond standard goals." },
  3: { label: "Meets Expectations",    tone: "slate", color: "#5C6B7A", desc: "Reliably meets all primary job expectations and responsibilities." },
  2: { label: "Needs Improvement",     tone: "amber", color: "#D97706", desc: "Inconsistent performance; targeted mentoring or training advised." },
  1: { label: "Unsatisfactory",        tone: "coral", color: "#C4432F", desc: "Fails to meet minimum criteria; immediate action plan required." },
};

export function getRatingTier(rating) {
  const r = Math.round(Number(rating) || 3);
  return RATING_TIERS[Math.max(1, Math.min(5, r))] || RATING_TIERS[3];
}

// ── Interactive & Display Star Component ─────────────────────────────────────
function StarRating({
  rating = 0,
  size = 15,
  interactive = false,
  onChange = null,
  showLabel = false,
}) {
  const [hovered, setHovered] = useState(0);
  const activeVal = interactive && hovered > 0 ? hovered : Math.round(Number(rating) || 0);

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <div
        style={{ display: "inline-flex", gap: 3, cursor: interactive ? "pointer" : "default" }}
        onMouseLeave={() => interactive && setHovered(0)}
      >
        {[1, 2, 3, 4, 5].map((i) => {
          const filled = i <= activeVal;
          return (
            <button
              key={i}
              type="button"
              disabled={!interactive}
              onClick={() => interactive && onChange && onChange(i)}
              onMouseEnter={() => interactive && setHovered(i)}
              style={{
                background: "none",
                border: "none",
                padding: 1,
                cursor: interactive ? "pointer" : "default",
                display: "inline-flex",
                alignItems: "center",
                transition: "transform 0.15s ease",
                transform: interactive && hovered === i ? "scale(1.25)" : "scale(1)",
              }}
              title={interactive ? `${i} Star${i > 1 ? "s" : ""}` : undefined}
            >
              <Star
                size={size}
                fill={filled ? C.amber : "none"}
                color={filled ? C.amber : C.border}
                strokeWidth={filled ? 1.5 : 1.8}
              />
            </button>
          );
        })}
      </div>
      {showLabel && (
        <span style={{ fontSize: 13, fontWeight: 700, color: C.ink, fontFamily: "Inter, sans-serif" }}>
          {activeVal}.0 / 5.0
        </span>
      )}
    </div>
  );
}

// ── Main Performance Page Component ──────────────────────────────────────────
export default function PerformancePage() {
  const [activeTab, setActiveTab] = useState("reviews"); // "reviews" | "analytics" | "training"
  const [reviews, setReviews] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [trainings, setTrainings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successToast, setSuccessToast] = useState("");

  // Filters & Controls
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState("ALL");
  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [selectedRating, setSelectedRating] = useState("ALL");
  const [selectedPeriod, setSelectedPeriod] = useState("ALL");
  const [viewMode, setViewMode] = useState("table"); // "table" | "grid"

  // Modals state
  const [viewingReview, setViewingReview] = useState(null);
  const [editingReview, setEditingReview] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isTrainingModalOpen, setIsTrainingModalOpen] = useState(false);
  const [deletingReviewId, setDeletingReviewId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State for New / Edit Review
  const [formData, setFormData] = useState({
    employee: "",
    period: "H1 2026",
    reviewer: "Admin",
    rating: 5,
    status: "Completed",
    comments: "",
  });

  // Form State for Training
  const [trainingForm, setTrainingForm] = useState({
    title: "",
    trainer: "",
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    location: "Online / Office",
    status: "Upcoming",
    description: "",
  });

  // Flash message helper
  const showToast = (msg) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(""), 4500);
  };

  // Initial Data Fetch
  const loadData = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    setErrorMsg("");

    try {
      const [revRes, empRes, trnRes] = await Promise.allSettled([
        fetchPerformanceReviews(),
        fetchEmployees({ status: "Active" }),
        fetchTrainings(),
      ]);

      if (revRes.status === "fulfilled") {
        const revData = Array.isArray(revRes.value) ? revRes.value : revRes.value?.results || [];
        setReviews(revData);
      } else {
        console.warn("Could not fetch performance reviews:", revRes.reason);
      }

      if (empRes.status === "fulfilled") {
        const empData = Array.isArray(empRes.value) ? empRes.value : empRes.value?.results || [];
        setEmployees(empData);
      }

      if (trnRes.status === "fulfilled") {
        const trnData = Array.isArray(trnRes.value) ? trnRes.value : trnRes.value?.results || [];
        setTrainings(trnData);
      }
    } catch (err) {
      setErrorMsg(err.message || "Failed to load performance management data.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // ── Calculated Metrics & Analytics ──────────────────────────────────────────
  const stats = useMemo(() => {
    const total = reviews.length;
    if (total === 0) {
      return {
        avg: "0.0",
        total: 0,
        completed: 0,
        pending: 0,
        completionRate: "0%",
        topPerformers: 0,
        topPerformersPct: "0%",
        needsImprovement: 0,
        ratingDist: [1, 2, 3, 4, 5].map((r) => ({ label: `${r} ★`, star: r, count: 0, pct: 0 })),
        deptAverages: [],
        topLeaderboard: [],
        uniqueDepts: [],
        uniquePeriods: [],
      };
    }

    const completed = reviews.filter((r) => r.status === "Completed").length;
    const pending = total - completed;
    const completionRate = `${Math.round((completed / total) * 100)}%`;
    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
    const avg = (sum / total).toFixed(1);

    const topPerformers = reviews.filter((r) => Number(r.rating) === 5).length;
    const topPerformersPct = `${Math.round((topPerformers / total) * 100)}%`;
    const needsImprovement = reviews.filter((r) => Number(r.rating) <= 2).length;

    // Rating distribution for BarChart
    const ratingDist = [1, 2, 3, 4, 5].map((star) => {
      const count = reviews.filter((r) => Math.round(Number(r.rating) || 0) === star).length;
      return {
        label: `${star} Star${star > 1 ? "s" : ""}`,
        star,
        count,
        pct: Math.round((count / total) * 100),
      };
    });

    // Department grouping and averages
    const deptMap = {};
    reviews.forEach((r) => {
      const dept = r.department || r.department_name || "General";
      if (!deptMap[dept]) deptMap[dept] = { totalRating: 0, count: 0 };
      deptMap[dept].totalRating += Number(r.rating) || 0;
      deptMap[dept].count += 1;
    });

    const deptAverages = Object.entries(deptMap)
      .map(([name, val]) => ({
        name,
        avg: (val.totalRating / val.count).toFixed(1),
        count: val.count,
      }))
      .sort((a, b) => b.avg - a.avg);

    // Top performers leaderboard
    const topLeaderboard = [...reviews]
      .filter((r) => Number(r.rating) >= 4)
      .sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0))
      .slice(0, 5);

    // Unique filter options
    const uniqueDepts = Array.from(new Set(reviews.map((r) => r.department || r.department_name).filter(Boolean)));
    const uniquePeriods = Array.from(new Set(reviews.map((r) => r.period).filter(Boolean)));

    return {
      avg,
      total,
      completed,
      pending,
      completionRate,
      topPerformers,
      topPerformersPct,
      needsImprovement,
      ratingDist,
      deptAverages,
      topLeaderboard,
      uniqueDepts,
      uniquePeriods,
    };
  }, [reviews]);

  // ── Filtered Reviews for Table / Grid ───────────────────────────────────────
  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      const name = (r.name || r.employee_name || "").toLowerCase();
      const code = (r.employeeId || r.employee_code || "").toLowerCase();
      const reviewer = (r.reviewer || "").toLowerCase();
      const comments = (r.comments || "").toLowerCase();
      const q = searchQuery.toLowerCase().trim();

      const matchesSearch = !q || name.includes(q) || code.includes(q) || reviewer.includes(q) || comments.includes(q);
      const matchesDept = selectedDept === "ALL" || (r.department || r.department_name) === selectedDept;
      const matchesStatus = selectedStatus === "ALL" || r.status === selectedStatus;
      const matchesPeriod = selectedPeriod === "ALL" || r.period === selectedPeriod;

      let matchesRating = true;
      if (selectedRating !== "ALL") {
        const rateNum = Number(selectedRating);
        if (rateNum === 2) {
          matchesRating = Number(r.rating) <= 2;
        } else {
          matchesRating = Number(r.rating) === rateNum;
        }
      }

      return matchesSearch && matchesDept && matchesStatus && matchesPeriod && matchesRating;
    });
  }, [reviews, searchQuery, selectedDept, selectedStatus, selectedRating, selectedPeriod]);

  // ── Handlers: Open Create Modal ─────────────────────────────────────────────
  const handleOpenCreate = () => {
    const firstEmp = employees.length > 0 ? employees[0].id : "";
    setFormData({
      employee: firstEmp,
      period: "H1 2026",
      reviewer: "Admin",
      rating: 5,
      status: "Completed",
      comments: "",
    });
    setIsCreateOpen(true);
  };

  // ── Handlers: Open Edit Modal ───────────────────────────────────────────────
  const handleOpenEdit = (review) => {
    setEditingReview(review);
    setFormData({
      employee: review.employee || "",
      period: review.period || "H1 2026",
      reviewer: review.reviewer || "Admin",
      rating: Number(review.rating) || 5,
      status: review.status || "Completed",
      comments: review.comments || "",
    });
  };

  // ── Handlers: Save (Create or Update) Review ────────────────────────────────
  const handleSaveReview = async (e) => {
    e.preventDefault();
    if (!formData.employee && !editingReview) {
      alert("Please select an employee.");
      return;
    }
    setSubmitting(true);

    try {
      if (editingReview) {
        // Update existing review
        const payload = {
          period: formData.period,
          reviewer: formData.reviewer,
          rating: Number(formData.rating),
          status: formData.status,
          comments: formData.comments,
        };
        const updated = await updatePerformanceReview(editingReview.id, payload);
        setReviews((prev) =>
          prev.map((r) => (r.id === editingReview.id ? { ...r, ...updated } : r))
        );
        showToast(`Performance review for ${editingReview.name || editingReview.employee_name || "Employee"} updated successfully.`);
        setEditingReview(null);
      } else {
        // Create new review
        const payload = {
          employee: Number(formData.employee),
          period: formData.period,
          reviewer: formData.reviewer || "Admin",
          rating: Number(formData.rating),
          status: formData.status,
          comments: formData.comments,
        };
        const created = await createPerformanceReview(payload);
        setReviews((prev) => [created, ...prev]);
        showToast("New performance review conducted and logged successfully.");
        setIsCreateOpen(false);
      }
    } catch (err) {
      alert(err.message || "Failed to save performance review.");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Handlers: Mark as Completed ────────────────────────────────────────────
  const handleMarkCompleted = async (review) => {
    try {
      await completePerformanceReview(review.id);
      setReviews((prev) =>
        prev.map((r) => (r.id === review.id ? { ...r, status: "Completed" } : r))
      );
      showToast(`Review for ${review.name || review.employee_name} marked as Completed.`);
    } catch (err) {
      alert(err.message || "Failed to mark review as completed.");
    }
  };

  // ── Handlers: Delete Review ────────────────────────────────────────────────
  const handleDeleteReview = async () => {
    if (!deletingReviewId) return;
    setSubmitting(true);
    try {
      await deletePerformanceReview(deletingReviewId);
      setReviews((prev) => prev.filter((r) => r.id !== deletingReviewId));
      showToast("Performance review deleted successfully.");
      setDeletingReviewId(null);
    } catch (err) {
      alert(err.message || "Failed to delete review.");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Handlers: Create Training Program ──────────────────────────────────────
  const handleSaveTraining = async (e) => {
    e.preventDefault();
    if (!trainingForm.title.trim() || !trainingForm.trainer.trim()) {
      alert("Please provide training title and trainer name.");
      return;
    }
    setSubmitting(true);
    try {
      const created = await createTraining(trainingForm);
      setTrainings((prev) => [created, ...prev]);
      showToast(`Training program "${trainingForm.title}" scheduled successfully.`);
      setIsTrainingModalOpen(false);
      setTrainingForm({
        title: "",
        trainer: "",
        start_date: new Date().toISOString().slice(0, 10),
        end_date: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
        location: "Online / Office",
        status: "Upcoming",
        description: "",
      });
    } catch (err) {
      alert(err.message || "Failed to create training program.");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Handlers: Delete Training ──────────────────────────────────────────────
  const handleDeleteTraining = async (id, title) => {
    if (!window.confirm(`Delete training program "${title}"?`)) return;
    try {
      await deleteTraining(id);
      setTrainings((prev) => prev.filter((t) => t.id !== id));
      showToast(`Training program "${title}" removed.`);
    } catch (err) {
      alert(err.message || "Failed to delete training program.");
    }
  };

  // ── Handlers: Export CSV ───────────────────────────────────────────────────
  const handleExportData = () => {
    if (filteredReviews.length === 0) {
      alert("No review records to export.");
      return;
    }
    const exportRows = filteredReviews.map((r) => ({
      ID: r.id,
      Employee_Code: r.employeeId || r.employee_code || "—",
      Employee_Name: r.name || r.employee_name || "—",
      Department: r.department || r.department_name || "—",
      Designation: r.designation || "—",
      Cycle_Period: r.period,
      Reviewer: r.reviewer,
      Rating: `${r.rating}/5`,
      Performance_Tier: getRatingTier(r.rating).label,
      Status: r.status,
      Comments: r.comments || "",
    }));
    exportToCSV(exportRows, `HRM_Performance_Reviews_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  // Loading Screen
  if (loading) {
    return (
      <div style={{ padding: 60, textAlign: "center", color: C.slate, fontFamily: "Inter, sans-serif" }}>
        <div style={{ display: "inline-flex", animation: "spin 1s linear infinite", marginBottom: 12 }}>
          <RefreshCw size={28} color={C.teal} />
        </div>
        <div style={{ fontSize: 16, fontWeight: 600, color: C.ink }}>Loading Performance Management Suite...</div>
        <div style={{ fontSize: 13, color: C.slateLight, marginTop: 4 }}>Retrieving reviews, ratings, and analytics...</div>
      </div>
    );
  }

  return (
    <div className="page-enter" style={{ maxWidth: 1340, margin: "0 auto" }}>
      {/* Toast Notification */}
      {successToast && (
        <div
          style={{
            position: "fixed",
            bottom: 24,
            right: 24,
            background: C.ink,
            color: "#fff",
            padding: "12px 20px",
            borderRadius: 8,
            boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
            display: "flex",
            alignItems: "center",
            gap: 10,
            zIndex: 9999,
            fontSize: 13.5,
            fontWeight: 500,
            borderLeft: `4px solid ${C.teal}`,
          }}
        >
          <CheckCircle2 size={18} color={C.teal} />
          {successToast}
        </div>
      )}

      {/* Page Header with Action Bar */}
      <PageHeader
        title="Performance Management"
        subtitle="Evaluate employee competencies, track appraisal cycles, inspect ratings & manage growth"
        action={
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <Button
              variant="outline"
              icon={RefreshCw}
              small
              onClick={() => loadData(true)}
              style={{ background: "#fff" }}
            >
              {refreshing ? "Refreshing..." : "Refresh"}
            </Button>
            <Button
              variant="outline"
              icon={Download}
              small
              onClick={handleExportData}
              style={{ background: "#fff" }}
            >
              Export CSV
            </Button>
            <Button
              variant="teal"
              icon={Plus}
              onClick={handleOpenCreate}
            >
              Conduct New Review
            </Button>
          </div>
        }
      />

      {/* Top Executive KPI Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: 16,
          marginBottom: 24,
        }}
      >
        {/* Average Rating Card */}
        <Card
          accent={C.amber}
          style={{
            background: "#fff",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: C.slate }}>Org Average Rating</span>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: C.amberSoft, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Star size={17} color={C.amber} fill={C.amber} />
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontFamily: "Sora, sans-serif", fontSize: 30, fontWeight: 700, color: C.ink }}>
                {stats.avg}
              </span>
              <span style={{ fontSize: 14, color: C.slate, fontWeight: 500 }}>/ 5.0</span>
            </div>
          </div>
          <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 8 }}>
            <StarRating rating={Number(stats.avg)} size={14} />
            <span style={{ fontSize: 12, color: C.slateLight, fontWeight: 500 }}>
              Across {stats.total} appraisals
            </span>
          </div>
        </Card>

        {/* Review Completion Rate */}
        <Card
          accent={C.teal}
          style={{
            background: "#fff",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: C.slate }}>Completion Rate</span>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: C.tealSoft, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <CheckCircle2 size={17} color={C.teal} />
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontFamily: "Sora, sans-serif", fontSize: 30, fontWeight: 700, color: C.ink }}>
                {stats.completionRate}
              </span>
              <span style={{ fontSize: 13, color: C.teal, fontWeight: 600 }}>
                ({stats.completed}/{stats.total} Completed)
              </span>
            </div>
          </div>
          <div style={{ marginTop: 12 }}>
            <div style={{ width: "100%", height: 6, background: C.border, borderRadius: 999, overflow: "hidden" }}>
              <div
                style={{
                  width: stats.completionRate,
                  height: "100%",
                  background: C.teal,
                  borderRadius: 999,
                  transition: "width 0.4s ease",
                }}
              />
            </div>
          </div>
        </Card>

        {/* Top Performers (5-Star) */}
        <Card
          accent="#6B46A8"
          style={{
            background: "#fff",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: C.slate }}>Top Performers (5 ★)</span>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: "#EFE8F7", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Award size={17} color="#6B46A8" />
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontFamily: "Sora, sans-serif", fontSize: 30, fontWeight: 700, color: C.ink }}>
                {stats.topPerformers}
              </span>
              <span style={{ fontSize: 13, color: "#6B46A8", fontWeight: 600 }}>
                {stats.topPerformersPct} of team
              </span>
            </div>
          </div>
          <div style={{ marginTop: 12, fontSize: 12, color: C.slateLight }}>
            Achieved maximum rating this review cycle
          </div>
        </Card>

        {/* Growth Focus / Needs Mentoring (<= 2-Star) */}
        <Card
          accent={C.coral}
          style={{
            background: "#fff",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
          }}
        >
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: C.slate }}>Growth Plan / Attention</span>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: C.coralSoft, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <AlertCircle size={17} color={C.coral} />
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
              <span style={{ fontFamily: "Sora, sans-serif", fontSize: 30, fontWeight: 700, color: C.ink }}>
                {stats.needsImprovement}
              </span>
              <span style={{ fontSize: 13, color: stats.needsImprovement > 0 ? C.coral : C.teal, fontWeight: 600 }}>
                {stats.needsImprovement > 0 ? "Requires PIP / Training" : "No critical gaps"}
              </span>
            </div>
          </div>
          <div style={{ marginTop: 12, fontSize: 12, color: C.slateLight }}>
            Rated ≤ 2 stars requiring development plans
          </div>
        </Card>
      </div>

      {/* Navigation Tabs */}
      <div
        style={{
          display: "flex",
          borderBottom: `2px solid ${C.border}`,
          marginBottom: 20,
          gap: 12,
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab("reviews")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "12px 18px",
            border: "none",
            background: "none",
            borderBottom: activeTab === "reviews" ? `3px solid ${C.teal}` : "3px solid transparent",
            fontFamily: "Inter, sans-serif",
            fontWeight: activeTab === "reviews" ? 700 : 500,
            fontSize: 14,
            color: activeTab === "reviews" ? C.teal : C.slate,
            cursor: "pointer",
            marginBottom: -2,
            transition: "all 0.15s ease",
          }}
        >
          <Users size={16} />
          Reviews & Evaluations
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: 999,
              background: activeTab === "reviews" ? C.tealSoft : "#E2E8F0",
              color: activeTab === "reviews" ? C.teal : C.slate,
            }}
          >
            {reviews.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("analytics")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "12px 18px",
            border: "none",
            background: "none",
            borderBottom: activeTab === "analytics" ? `3px solid ${C.teal}` : "3px solid transparent",
            fontFamily: "Inter, sans-serif",
            fontWeight: activeTab === "analytics" ? 700 : 500,
            fontSize: 14,
            color: activeTab === "analytics" ? C.teal : C.slate,
            cursor: "pointer",
            marginBottom: -2,
            transition: "all 0.15s ease",
          }}
        >
          <BarChart2 size={16} />
          Analytics & Benchmarks
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("training")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "12px 18px",
            border: "none",
            background: "none",
            borderBottom: activeTab === "training" ? `3px solid ${C.teal}` : "3px solid transparent",
            fontFamily: "Inter, sans-serif",
            fontWeight: activeTab === "training" ? 700 : 500,
            fontSize: 14,
            color: activeTab === "training" ? C.teal : C.slate,
            cursor: "pointer",
            marginBottom: -2,
            transition: "all 0.15s ease",
          }}
        >
          <BookOpen size={16} />
          Training & Skill Upskilling
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              padding: "2px 8px",
              borderRadius: 999,
              background: activeTab === "training" ? C.tealSoft : "#E2E8F0",
              color: activeTab === "training" ? C.teal : C.slate,
            }}
          >
            {trainings.length}
          </span>
        </button>
      </div>

      {/* ═══════════════════════════════════════════════════════════════════════
          TAB 1: REVIEWS DIRECTORY
         ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === "reviews" && (
        <div>
          {/* Filter & Search Bar */}
          <Card style={{ padding: "16px 20px", marginBottom: 20, background: "#fff" }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 12,
                alignItems: "center",
              }}
            >
              {/* Search Box */}
              <div style={{ position: "relative", minWidth: 220 }}>
                <Search
                  size={16}
                  color={C.slateLight}
                  style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
                />
                <input
                  type="text"
                  placeholder="Search employee, ID, reviewer..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "9px 12px 9px 36px",
                    fontFamily: "Inter, sans-serif",
                    fontSize: 13.5,
                    borderRadius: 7,
                    border: `1px solid ${C.border}`,
                    outline: "none",
                    color: C.ink,
                  }}
                />
              </div>

              {/* Department Filter */}
              <div>
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    fontFamily: "Inter, sans-serif",
                    fontSize: 13.5,
                    borderRadius: 7,
                    border: `1px solid ${C.border}`,
                    outline: "none",
                    background: "#fff",
                    color: C.ink,
                  }}
                >
                  <option value="ALL">All Departments</option>
                  {stats.uniqueDepts.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              {/* Period Filter */}
              <div>
                <select
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    fontFamily: "Inter, sans-serif",
                    fontSize: 13.5,
                    borderRadius: 7,
                    border: `1px solid ${C.border}`,
                    outline: "none",
                    background: "#fff",
                    color: C.ink,
                  }}
                >
                  <option value="ALL">All Review Cycles</option>
                  {stats.uniquePeriods.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              {/* Rating Filter */}
              <div>
                <select
                  value={selectedRating}
                  onChange={(e) => setSelectedRating(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    fontFamily: "Inter, sans-serif",
                    fontSize: 13.5,
                    borderRadius: 7,
                    border: `1px solid ${C.border}`,
                    outline: "none",
                    background: "#fff",
                    color: C.ink,
                  }}
                >
                  <option value="ALL">All Ratings (1 - 5)</option>
                  <option value="5">5 Stars (Exceptional)</option>
                  <option value="4">4 Stars (Exceeds Goals)</option>
                  <option value="3">3 Stars (Meets Standard)</option>
                  <option value="2">≤ 2 Stars (Needs Mentoring)</option>
                </select>
              </div>

              {/* Status Filter */}
              <div>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    fontFamily: "Inter, sans-serif",
                    fontSize: 13.5,
                    borderRadius: 7,
                    border: `1px solid ${C.border}`,
                    outline: "none",
                    background: "#fff",
                    color: C.ink,
                  }}
                >
                  <option value="ALL">All Statuses</option>
                  <option value="Completed">Completed</option>
                  <option value="Pending">Pending Review</option>
                </select>
              </div>

              {/* View Mode Toggle */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 4 }}>
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  title="Table View"
                  style={{
                    padding: "7px 11px",
                    borderRadius: 6,
                    border: `1px solid ${viewMode === "table" ? C.teal : C.border}`,
                    background: viewMode === "table" ? C.tealSoft : "#fff",
                    color: viewMode === "table" ? C.teal : C.slate,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <List size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  title="Cards Grid View"
                  style={{
                    padding: "7px 11px",
                    borderRadius: 6,
                    border: `1px solid ${viewMode === "grid" ? C.teal : C.border}`,
                    background: viewMode === "grid" ? C.tealSoft : "#fff",
                    color: viewMode === "grid" ? C.teal : C.slate,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <LayoutGrid size={16} />
                </button>
              </div>
            </div>

            {/* Active Filters Summary */}
            {(searchQuery || selectedDept !== "ALL" || selectedStatus !== "ALL" || selectedRating !== "ALL" || selectedPeriod !== "ALL") && (
              <div
                style={{
                  marginTop: 12,
                  paddingTop: 10,
                  borderTop: `1px solid ${C.border}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontSize: 12.5,
                  color: C.slate,
                }}
              >
                <span>
                  Showing <b>{filteredReviews.length}</b> of {reviews.length} total reviews matching filters
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedDept("ALL");
                    setSelectedStatus("ALL");
                    setSelectedRating("ALL");
                    setSelectedPeriod("ALL");
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    color: C.coral,
                    fontWeight: 600,
                    cursor: "pointer",
                    padding: 0,
                  }}
                >
                  Clear all filters
                </button>
              </div>
            )}
          </Card>

          {/* TABLE VIEW */}
          {viewMode === "table" && (
            <Card style={{ padding: 0, overflow: "hidden", background: "#fff" }}>
              {filteredReviews.length === 0 ? (
                <EmptyState text="No performance reviews found matching the selected criteria." />
              ) : (
                <Table
                  columns={["Employee", "Department & Role", "Period", "Reviewer", "Rating & Tier", "Status", "Actions"]}
                  rows={filteredReviews}
                  renderRow={(r) => {
                    const empName = r.name || r.employee_name || "Employee";
                    const empCode = r.employeeId || r.employee_code || "";
                    const dept = r.department || r.department_name || "General";
                    const role = r.designation || "Staff";
                    const tier = getRatingTier(r.rating);

                    return (
                      <tr
                        key={r.id}
                        className="hoverable"
                        style={{
                          borderBottom: `1px solid ${C.border}`,
                          transition: "background 0.15s ease",
                        }}
                      >
                        {/* Employee Column */}
                        <td style={{ padding: "12px 16px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <Avatar name={empName} size={34} />
                            <div>
                              <div style={{ fontWeight: 600, color: C.ink, fontSize: 13.5 }}>
                                {empName}
                              </div>
                              {empCode && (
                                <div style={{ fontSize: 11.5, color: C.slateLight, fontFamily: "monospace" }}>
                                  {empCode}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Department & Role */}
                        <td style={{ padding: "12px 16px" }}>
                          <div style={{ color: C.ink, fontSize: 13, fontWeight: 500 }}>{dept}</div>
                          <div style={{ color: C.slateLight, fontSize: 11.5 }}>{role}</div>
                        </td>

                        {/* Review Period */}
                        <td style={{ padding: "12px 16px" }}>
                          <span
                            style={{
                              background: "#EEF2F6",
                              color: C.ink,
                              padding: "3px 8px",
                              borderRadius: 6,
                              fontSize: 12,
                              fontWeight: 600,
                            }}
                          >
                            {r.period}
                          </span>
                        </td>

                        {/* Reviewer */}
                        <td style={{ padding: "12px 16px", color: C.slate, fontSize: 13 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                            <ShieldCheck size={14} color={C.teal} />
                            {r.reviewer || "Admin"}
                          </div>
                        </td>

                        {/* Rating & Tier */}
                        <td style={{ padding: "12px 16px" }}>
                          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                            <StarRating rating={r.rating} size={14} />
                            <Pill tone={tier.tone}>{tier.label} ({r.rating}.0)</Pill>
                          </div>
                        </td>

                        {/* Status */}
                        <td style={{ padding: "12px 16px" }}>
                          <Pill tone={statusTone(r.status)}>{r.status}</Pill>
                        </td>

                        {/* Actions */}
                        <td style={{ padding: "12px 16px", textAlign: "right" }}>
                          <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                            <Button
                              small
                              variant="ghost"
                              icon={Eye}
                              onClick={() => setViewingReview(r)}
                              title="View full review"
                            >
                              View
                            </Button>

                            <Button
                              small
                              variant="outline"
                              icon={Edit2}
                              onClick={() => handleOpenEdit(r)}
                              title="Edit review"
                            >
                              Edit
                            </Button>

                            {r.status === "Pending" && (
                              <Button
                                small
                                variant="teal"
                                icon={Check}
                                onClick={() => handleMarkCompleted(r)}
                                title="Mark as Completed"
                              >
                                Complete
                              </Button>
                            )}

                            <button
                              type="button"
                              onClick={() => setDeletingReviewId(r.id)}
                              title="Delete review"
                              style={{
                                background: "none",
                                border: "none",
                                cursor: "pointer",
                                padding: 6,
                                color: C.coral,
                                borderRadius: 6,
                                display: "flex",
                                alignItems: "center",
                              }}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }}
                />
              )}
            </Card>
          )}

          {/* GRID CARDS VIEW */}
          {viewMode === "grid" && (
            <div>
              {filteredReviews.length === 0 ? (
                <Card style={{ background: "#fff" }}>
                  <EmptyState text="No performance reviews found matching the selected criteria." />
                </Card>
              ) : (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
                    gap: 16,
                  }}
                >
                  {filteredReviews.map((r) => {
                    const empName = r.name || r.employee_name || "Employee";
                    const empCode = r.employeeId || r.employee_code || "";
                    const dept = r.department || r.department_name || "General";
                    const tier = getRatingTier(r.rating);

                    return (
                      <Card
                        key={r.id}
                        style={{
                          background: "#fff",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                          padding: 18,
                          position: "relative",
                          borderTop: `4px solid ${tier.color}`,
                          boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                        }}
                      >
                        {/* Top Card Info */}
                        <div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <Avatar name={empName} size={42} />
                              <div>
                                <div style={{ fontWeight: 700, color: C.ink, fontSize: 15, fontFamily: "Sora, sans-serif" }}>
                                  {empName}
                                </div>
                                <div style={{ fontSize: 12, color: C.slate }}>
                                  {dept} {empCode && `· ${empCode}`}
                                </div>
                              </div>
                            </div>
                            <Pill tone={statusTone(r.status)}>{r.status}</Pill>
                          </div>

                          {/* Star Score & Tier Badge */}
                          <div
                            style={{
                              background: C.canvas,
                              padding: "10px 12px",
                              borderRadius: 8,
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              marginBottom: 12,
                            }}
                          >
                            <StarRating rating={r.rating} size={15} showLabel />
                            <Pill tone={tier.tone}>{tier.label}</Pill>
                          </div>

                          {/* Comments Preview */}
                          <div
                            style={{
                              fontSize: 12.5,
                              color: C.slate,
                              lineHeight: 1.5,
                              fontStyle: "italic",
                              marginBottom: 14,
                              background: "#F8FAFC",
                              padding: "8px 10px",
                              borderRadius: 6,
                              minHeight: 46,
                            }}
                          >
                            "{r.comments ? (r.comments.length > 90 ? r.comments.slice(0, 90) + "..." : r.comments) : "No detailed review notes added."}"
                          </div>

                          {/* Meta: Period & Reviewer */}
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: 11.5,
                              color: C.slateLight,
                              paddingTop: 8,
                              borderTop: `1px solid ${C.border}`,
                              marginBottom: 12,
                            }}
                          >
                            <span>Cycle: <b>{r.period}</b></span>
                            <span>Reviewer: <b>{r.reviewer || "Admin"}</b></span>
                          </div>
                        </div>

                        {/* Bottom Card Actions */}
                        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                          <Button small variant="ghost" icon={Eye} onClick={() => setViewingReview(r)}>
                            View
                          </Button>
                          <Button small variant="outline" icon={Edit2} onClick={() => handleOpenEdit(r)}>
                            Edit
                          </Button>
                          {r.status === "Pending" && (
                            <Button small variant="teal" icon={Check} onClick={() => handleMarkCompleted(r)}>
                              Complete
                            </Button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeletingReviewId(r.id)}
                            style={{
                              background: "none",
                              border: "none",
                              cursor: "pointer",
                              padding: "6px 8px",
                              color: C.coral,
                              borderRadius: 6,
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TAB 2: ANALYTICS & BENCHMARKS
         ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === "analytics" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))", gap: 20 }}>
          {/* Card 1: Rating Distribution Bar Chart */}
          <Card style={{ background: "#fff" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontFamily: "Sora, sans-serif", fontSize: 16, color: C.ink }}>
                  Rating Distribution
                </h3>
                <p style={{ margin: "2px 0 0", fontSize: 12.5, color: C.slate }}>
                  Score frequency across all {stats.total} performance reviews
                </p>
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: C.teal }}>
                Avg: {stats.avg} / 5.0
              </div>
            </div>

            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stats.ratingDist} barSize={38}>
                <CartesianGrid stroke={C.border} vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fontFamily: "Inter" }} stroke="transparent" />
                <YAxis tick={{ fontSize: 12, fontFamily: "Inter" }} stroke="transparent" allowDecimals={false} />
                <Tooltip
                  formatter={(val, name, item) => [`${val} reviews (${item.payload.pct}%)`, "Count"]}
                  contentStyle={{ fontFamily: "Inter", fontSize: 12.5, borderRadius: 8, boxShadow: "0 4px 14px rgba(0,0,0,0.08)" }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {stats.ratingDist.map((entry) => {
                    const colorMap = {
                      1: C.coral,
                      2: "#F97316",
                      3: C.amber,
                      4: C.blue,
                      5: C.teal,
                    };
                    return <Cell key={entry.star} fill={colorMap[entry.star] || C.teal} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>

            {/* Distribution Summary Strip */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(5, 1fr)",
                gap: 8,
                marginTop: 16,
                paddingTop: 14,
                borderTop: `1px solid ${C.border}`,
                textAlign: "center",
              }}
            >
              {stats.ratingDist.map((item) => (
                <div key={item.star} style={{ padding: "6px 4px", borderRadius: 6, background: C.canvas }}>
                  <div style={{ fontSize: 11.5, color: C.slate, fontWeight: 600 }}>{item.star} ★</div>
                  <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>{item.count}</div>
                  <div style={{ fontSize: 11, color: C.slateLight }}>{item.pct}%</div>
                </div>
              ))}
            </div>
          </Card>

          {/* Card 2: Performance Tier Matrix */}
          <Card style={{ background: "#fff" }}>
            <h3 style={{ margin: "0 0 4px", fontFamily: "Sora, sans-serif", fontSize: 16, color: C.ink }}>
              Performance Tier Breakdown
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: 12.5, color: C.slate }}>
              Classification by appraisal competency standards
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[
                { star: 5, label: "Exceptional",            color: "#0F766E", bg: C.tealSoft,  icon: Sparkles },
                { star: 4, label: "Exceeds Expectations",  color: "#2563EB", bg: C.blueSoft,  icon: TrendingUp },
                { star: 3, label: "Meets Expectations",    color: "#5C6B7A", bg: "#EEF1F5",   icon: Check },
                { star: 2, label: "Needs Improvement",     color: "#D97706", bg: C.amberSoft, icon: AlertCircle },
                { star: 1, label: "Unsatisfactory",        color: "#C4432F", bg: C.coralSoft, icon: XCircle },
              ].map((tier) => {
                const count = reviews.filter((r) => Math.round(Number(r.rating) || 0) === tier.star).length;
                const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
                const IconComp = tier.icon;

                return (
                  <div
                    key={tier.star}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 14px",
                      borderRadius: 8,
                      border: `1px solid ${C.border}`,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 12, flex: 1 }}>
                      <div
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 6,
                          background: tier.bg,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: tier.color,
                          flexShrink: 0,
                        }}
                      >
                        <IconComp size={16} />
                      </div>
                      <div style={{ flex: 1, minWidth: 140 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 600, color: C.ink }}>
                          {tier.label} ({tier.star} ★)
                        </div>
                        <div style={{ width: "85%", height: 5, background: C.border, borderRadius: 999, marginTop: 5, overflow: "hidden" }}>
                          <div style={{ width: `${pct}%`, height: "100%", background: tier.color, borderRadius: 999 }} />
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: "right", marginLeft: 16 }}>
                      <div style={{ fontSize: 15, fontWeight: 700, color: C.ink }}>{count}</div>
                      <div style={{ fontSize: 11.5, color: C.slateLight }}>{pct}% of team</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Card 3: Department Performance Comparison */}
          <Card style={{ background: "#fff" }}>
            <h3 style={{ margin: "0 0 4px", fontFamily: "Sora, sans-serif", fontSize: 16, color: C.ink }}>
              Department Benchmarks
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: 12.5, color: C.slate }}>
              Average performance rating ranked by department
            </p>

            {stats.deptAverages.length === 0 ? (
              <EmptyState text="No departmental appraisal data recorded." />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {stats.deptAverages.map((dept, idx) => {
                  const pct = Math.round((Number(dept.avg) / 5) * 100);
                  const isTop = idx === 0;

                  return (
                    <div key={dept.name} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <Building2 size={15} color={isTop ? C.teal : C.slate} />
                          <span style={{ fontSize: 13.5, fontWeight: 600, color: C.ink }}>
                            {dept.name}
                          </span>
                          {isTop && (
                            <span style={{ fontSize: 11, background: C.tealSoft, color: C.teal, padding: "2px 6px", borderRadius: 4, fontWeight: 700 }}>
                              Top Rated
                            </span>
                          )}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ fontSize: 12, color: C.slateLight }}>({dept.count} reviews)</span>
                          <span style={{ fontSize: 14, fontWeight: 700, color: isTop ? C.teal : C.ink }}>
                            {dept.avg} / 5.0
                          </span>
                        </div>
                      </div>
                      <div style={{ width: "100%", height: 7, background: C.border, borderRadius: 999, overflow: "hidden" }}>
                        <div
                          style={{
                            width: `${pct}%`,
                            height: "100%",
                            background: isTop ? C.teal : C.blue,
                            borderRadius: 999,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Card 4: Top Performers Spotlight */}
          <Card style={{ background: "#fff" }}>
            <h3 style={{ margin: "0 0 4px", fontFamily: "Sora, sans-serif", fontSize: 16, color: C.ink }}>
              Top Performers Spotlight
            </h3>
            <p style={{ margin: "0 0 16px", fontSize: 12.5, color: C.slate }}>
              High-achieving team members with top ratings
            </p>

            {stats.topLeaderboard.length === 0 ? (
              <EmptyState text="No 4+ star reviews found for this review period." />
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {stats.topLeaderboard.map((r, i) => {
                  const empName = r.name || r.employee_name || "Employee";
                  const dept = r.department || r.department_name || "General";
                  const medals = ["🥇", "🥈", "🥉", "⭐", "⭐"];

                  return (
                    <div
                      key={r.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "10px 14px",
                        borderRadius: 8,
                        background: i === 0 ? "#F8FCFB" : C.canvas,
                        border: `1px solid ${i === 0 ? C.tealSoft : C.border}`,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <span style={{ fontSize: 18 }}>{medals[i] || "⭐"}</span>
                        <Avatar name={empName} size={36} />
                        <div>
                          <div style={{ fontSize: 13.5, fontWeight: 700, color: C.ink }}>
                            {empName}
                          </div>
                          <div style={{ fontSize: 12, color: C.slate }}>
                            {dept} · {r.period}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <StarRating rating={r.rating} size={13} />
                        <span style={{ fontSize: 13.5, fontWeight: 700, color: C.ink }}>
                          {r.rating}.0
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          TAB 3: TRAINING & SKILL DEVELOPMENT
         ═══════════════════════════════════════════════════════════════════════ */}
      {activeTab === "training" && (
        <div>
          {/* Training Header */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 18,
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div>
              <h2 style={{ fontFamily: "Sora, sans-serif", fontSize: 18, fontWeight: 700, color: C.ink, margin: 0 }}>
                Corporate Upskilling & Growth Programs
              </h2>
              <p style={{ fontFamily: "Inter, sans-serif", fontSize: 13, color: C.slate, margin: "3px 0 0" }}>
                Targeted workshops and skill-building modules designed from appraisal insights
              </p>
            </div>
            <Button
              variant="teal"
              icon={Plus}
              onClick={() => setIsTrainingModalOpen(true)}
            >
              Schedule New Training
            </Button>
          </div>

          {/* Training Cards Grid */}
          {trainings.length === 0 ? (
            <Card style={{ background: "#fff" }}>
              <EmptyState text="No active training sessions scheduled. Click '+ Schedule New Training' to organize a program." />
            </Card>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
                gap: 16,
              }}
            >
              {trainings.map((trn) => {
                const isUpcoming = trn.status === "Upcoming";
                const isCompleted = trn.status === "Completed";
                const tone = isCompleted ? "teal" : isUpcoming ? "blue" : "amber";

                return (
                  <Card
                    key={trn.id}
                    style={{
                      background: "#fff",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      padding: 20,
                      boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                      borderTop: `4px solid ${isCompleted ? C.teal : isUpcoming ? C.blue : C.amber}`,
                    }}
                  >
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                        <div style={{ width: 36, height: 36, borderRadius: 8, background: C.canvas, display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <BookOpen size={18} color={isCompleted ? C.teal : C.blue} />
                        </div>
                        <Pill tone={tone}>{trn.status}</Pill>
                      </div>

                      <h4 style={{ fontFamily: "Sora, sans-serif", fontSize: 16, fontWeight: 700, color: C.ink, margin: "0 0 6px" }}>
                        {trn.title}
                      </h4>
                      <p style={{ fontSize: 13, color: C.slate, lineHeight: 1.5, margin: "0 0 14px", minHeight: 40 }}>
                        {trn.description || "Comprehensive corporate development program to enhance workforce competencies."}
                      </p>

                      <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 12.5, color: C.slate, background: C.canvas, padding: "10px 12px", borderRadius: 8, marginBottom: 14 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <User size={13} color={C.slateLight} />
                          <span>Trainer: <b>{trn.trainer}</b></span>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <Calendar size={13} color={C.slateLight} />
                          <span>Dates: {trn.start_date} to {trn.end_date}</span>
                        </div>
                        {trn.location && (
                          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            <Clock size={13} color={C.slateLight} />
                            <span>Venue: {trn.location}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 10, borderTop: `1px solid ${C.border}` }}>
                      <span style={{ fontSize: 12, color: C.slateLight }}>
                        {trn.enrollment_count || 0} Employees Enrolled
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteTraining(trn.id, trn.title)}
                        style={{
                          background: "none",
                          border: "none",
                          color: C.coral,
                          cursor: "pointer",
                          fontSize: 12.5,
                          fontWeight: 600,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <Trash2 size={14} /> Remove
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL: CONDUCT / EDIT PERFORMANCE REVIEW
         ═══════════════════════════════════════════════════════════════════════ */}
      {(isCreateOpen || editingReview) && (
        <Modal
          title={editingReview ? `Edit Appraisal: ${editingReview.name || editingReview.employee_name}` : "Conduct Performance Review"}
          onClose={() => {
            setIsCreateOpen(false);
            setEditingReview(null);
          }}
          width={540}
        >
          <form onSubmit={handleSaveReview}>
            {/* Employee Selection */}
            {!editingReview ? (
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                  Select Employee <span style={{ color: C.coral }}>*</span>
                </label>
                <select
                  required
                  value={formData.employee}
                  onChange={(e) => setFormData({ ...formData, employee: e.target.value })}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "9px 12px",
                    borderRadius: 7,
                    border: `1px solid ${C.border}`,
                    fontFamily: "Inter, sans-serif",
                    fontSize: 13.5,
                    color: C.ink,
                    background: "#fff",
                  }}
                >
                  <option value="">-- Choose active employee --</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} {emp.employee_code ? `(${emp.employee_code})` : ""} — {emp.department_name || emp.department || "Staff"}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "10px 14px",
                  background: C.canvas,
                  borderRadius: 8,
                  marginBottom: 16,
                }}
              >
                <Avatar name={editingReview.name || editingReview.employee_name || "E"} size={36} />
                <div>
                  <div style={{ fontWeight: 700, color: C.ink, fontSize: 14 }}>
                    {editingReview.name || editingReview.employee_name}
                  </div>
                  <div style={{ fontSize: 12, color: C.slate }}>
                    {editingReview.department || editingReview.department_name} · {editingReview.employeeId || editingReview.employee_code || "Staff"}
                  </div>
                </div>
              </div>
            )}

            {/* Cycle Period & Reviewer Name */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                  Appraisal Period / Cycle <span style={{ color: C.coral }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. H1 2026, Q3 2026"
                  value={formData.period}
                  onChange={(e) => setFormData({ ...formData, period: e.target.value })}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "9px 12px",
                    borderRadius: 7,
                    border: `1px solid ${C.border}`,
                    fontFamily: "Inter, sans-serif",
                    fontSize: 13.5,
                    color: C.ink,
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                  Reviewer / Evaluator <span style={{ color: C.coral }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Admin / Team Lead"
                  value={formData.reviewer}
                  onChange={(e) => setFormData({ ...formData, reviewer: e.target.value })}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "9px 12px",
                    borderRadius: 7,
                    border: `1px solid ${C.border}`,
                    fontFamily: "Inter, sans-serif",
                    fontSize: 13.5,
                    color: C.ink,
                  }}
                />
              </div>
            </div>

            {/* Interactive Star Rating Selector */}
            <div
              style={{
                background: "#F8FCFB",
                border: `1px solid ${C.tealSoft}`,
                borderRadius: 8,
                padding: "14px 16px",
                marginBottom: 16,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 700, color: C.ink }}>
                  Overall Competency Rating <span style={{ color: C.coral }}>*</span>
                </span>
                <span style={{ fontSize: 13, fontWeight: 700, color: C.teal }}>
                  {formData.rating}.0 / 5.0
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <StarRating
                  rating={formData.rating}
                  size={26}
                  interactive
                  onChange={(val) => setFormData({ ...formData, rating: val })}
                />
                <Pill tone={getRatingTier(formData.rating).tone}>
                  {getRatingTier(formData.rating).label}
                </Pill>
              </div>

              <div style={{ fontSize: 12, color: C.slate, marginTop: 8, lineHeight: 1.4 }}>
                {getRatingTier(formData.rating).desc}
              </div>
            </div>

            {/* Status Select */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                Appraisal Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "9px 12px",
                  borderRadius: 7,
                  border: `1px solid ${C.border}`,
                  fontFamily: "Inter, sans-serif",
                  fontSize: 13.5,
                  color: C.ink,
                  background: "#fff",
                }}
              >
                <option value="Completed">Completed (Finalized Evaluation)</option>
                <option value="Pending">Pending (Draft / In Review)</option>
              </select>
            </div>

            {/* Comments / Feedback Textarea */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                Evaluator Feedback & Growth Notes
              </label>
              <textarea
                rows={4}
                placeholder="Highlight key accomplishments, productivity, teamwork strengths, and areas recommended for upskilling..."
                value={formData.comments}
                onChange={(e) => setFormData({ ...formData, comments: e.target.value })}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "10px 12px",
                  borderRadius: 7,
                  border: `1px solid ${C.border}`,
                  fontFamily: "Inter, sans-serif",
                  fontSize: 13.5,
                  color: C.ink,
                  outline: "none",
                  resize: "vertical",
                }}
              />
            </div>

            {/* Modal Actions */}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 14, borderTop: `1px solid ${C.border}` }}>
              <Button
                variant="outline"
                onClick={() => {
                  setIsCreateOpen(false);
                  setEditingReview(null);
                }}
              >
                Cancel
              </Button>
              <Button
                variant="teal"
                type="submit"
                disabled={submitting}
              >
                {submitting ? "Saving..." : editingReview ? "Update Review" : "Save & Publish Review"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL: DETAILED REVIEW VIEW
         ═══════════════════════════════════════════════════════════════════════ */}
      {viewingReview && (
        <Modal
          title="Appraisal Summary & Assessment"
          onClose={() => setViewingReview(null)}
          width={520}
        >
          {(() => {
            const empName = viewingReview.name || viewingReview.employee_name || "Employee";
            const empCode = viewingReview.employeeId || viewingReview.employee_code || "—";
            const dept = viewingReview.department || viewingReview.department_name || "General";
            const role = viewingReview.designation || "Staff";
            const tier = getRatingTier(viewingReview.rating);

            return (
              <div>
                {/* Executive Profile Header */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 14,
                    paddingBottom: 16,
                    borderBottom: `1px solid ${C.border}`,
                    marginBottom: 16,
                  }}
                >
                  <Avatar name={empName} size={54} />
                  <div>
                    <h3 style={{ margin: 0, fontFamily: "Sora, sans-serif", fontSize: 18, fontWeight: 700, color: C.ink }}>
                      {empName}
                    </h3>
                    <div style={{ fontSize: 13, color: C.slate, marginTop: 2 }}>
                      {dept} · {role} {empCode !== "—" && `(${empCode})`}
                    </div>
                    <div style={{ marginTop: 6 }}>
                      <Pill tone={statusTone(viewingReview.status)}>{viewingReview.status}</Pill>
                    </div>
                  </div>
                </div>

                {/* Rating Banner */}
                <div
                  style={{
                    background: C.canvas,
                    padding: "16px 18px",
                    borderRadius: 10,
                    borderLeft: `4px solid ${tier.color}`,
                    marginBottom: 18,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: C.ink }}>
                      Overall Performance Score
                    </span>
                    <span style={{ fontSize: 16, fontWeight: 800, color: tier.color, fontFamily: "Sora, sans-serif" }}>
                      {viewingReview.rating}.0 / 5.0
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <StarRating rating={viewingReview.rating} size={18} />
                    <Pill tone={tier.tone}>{tier.label}</Pill>
                  </div>
                  <div style={{ fontSize: 12, color: C.slate, marginTop: 8 }}>
                    {tier.desc}
                  </div>
                </div>

                {/* Metadata Fields */}
                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 18, fontSize: 13 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${C.border}` }}>
                    <span style={{ color: C.slate, fontWeight: 600 }}>Review Cycle</span>
                    <span style={{ color: C.ink, fontWeight: 600 }}>{viewingReview.period}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: `1px solid ${C.border}` }}>
                    <span style={{ color: C.slate, fontWeight: 600 }}>Evaluated By</span>
                    <span style={{ color: C.ink, fontWeight: 600 }}>{viewingReview.reviewer || "Admin"}</span>
                  </div>
                </div>

                {/* Comments Block */}
                <div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: C.slate, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 }}>
                    Written Appraisal & Feedback
                  </div>
                  <div
                    style={{
                      background: "#F8FAFC",
                      border: `1px solid ${C.border}`,
                      borderRadius: 8,
                      padding: 14,
                      fontSize: 13.5,
                      color: C.ink,
                      lineHeight: 1.6,
                      fontStyle: "italic",
                    }}
                  >
                    "{viewingReview.comments || "No comprehensive comments entered for this appraisal."}"
                  </div>
                </div>

                {/* Modal Footer */}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 22, paddingTop: 14, borderTop: `1px solid ${C.border}` }}>
                  <Button
                    variant="outline"
                    icon={Edit2}
                    onClick={() => {
                      const rev = viewingReview;
                      setViewingReview(null);
                      handleOpenEdit(rev);
                    }}
                  >
                    Edit Appraisal
                  </Button>
                  <Button variant="primary" onClick={() => setViewingReview(null)}>
                    Close
                  </Button>
                </div>
              </div>
            );
          })()}
        </Modal>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL: SCHEDULE TRAINING
         ═══════════════════════════════════════════════════════════════════════ */}
      {isTrainingModalOpen && (
        <Modal
          title="Schedule Upskilling / Training Program"
          onClose={() => setIsTrainingModalOpen(false)}
          width={520}
        >
          <form onSubmit={handleSaveTraining}>
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 5 }}>
                Training Course Title <span style={{ color: C.coral }}>*</span>
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Advanced Cloud Architecture, Team Leadership"
                value={trainingForm.title}
                onChange={(e) => setTrainingForm({ ...trainingForm, title: e.target.value })}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "9px 12px",
                  borderRadius: 7,
                  border: `1px solid ${C.border}`,
                  fontSize: 13.5,
                  fontFamily: "Inter, sans-serif",
                  color: C.ink,
                }}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 5 }}>
                  Instructor / Trainer <span style={{ color: C.coral }}>*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. Rajesh Verma"
                  value={trainingForm.trainer}
                  onChange={(e) => setTrainingForm({ ...trainingForm, trainer: e.target.value })}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "9px 12px",
                    borderRadius: 7,
                    border: `1px solid ${C.border}`,
                    fontSize: 13.5,
                    color: C.ink,
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 5 }}>
                  Location / Mode
                </label>
                <input
                  type="text"
                  placeholder="e.g. Zoom / Boardroom B"
                  value={trainingForm.location}
                  onChange={(e) => setTrainingForm({ ...trainingForm, location: e.target.value })}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "9px 12px",
                    borderRadius: 7,
                    border: `1px solid ${C.border}`,
                    fontSize: 13.5,
                    color: C.ink,
                  }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 5 }}>
                  Start Date
                </label>
                <input
                  type="date"
                  value={trainingForm.start_date}
                  onChange={(e) => setTrainingForm({ ...trainingForm, start_date: e.target.value })}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "9px 12px",
                    borderRadius: 7,
                    border: `1px solid ${C.border}`,
                    fontSize: 13.5,
                    color: C.ink,
                  }}
                />
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 5 }}>
                  End Date
                </label>
                <input
                  type="date"
                  value={trainingForm.end_date}
                  onChange={(e) => setTrainingForm({ ...trainingForm, end_date: e.target.value })}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "9px 12px",
                    borderRadius: 7,
                    border: `1px solid ${C.border}`,
                    fontSize: 13.5,
                    color: C.ink,
                  }}
                />
              </div>
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 5 }}>
                Training Status
              </label>
              <select
                value={trainingForm.status}
                onChange={(e) => setTrainingForm({ ...trainingForm, status: e.target.value })}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "9px 12px",
                  borderRadius: 7,
                  border: `1px solid ${C.border}`,
                  fontSize: 13.5,
                  color: C.ink,
                  background: "#fff",
                }}
              >
                <option value="Upcoming">Upcoming</option>
                <option value="Ongoing">Ongoing</option>
                <option value="Completed">Completed</option>
                <option value="Cancelled">Cancelled</option>
              </select>
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 5 }}>
                Course Description & Goals
              </label>
              <textarea
                rows={3}
                placeholder="Objectives and expected competency outcomes..."
                value={trainingForm.description}
                onChange={(e) => setTrainingForm({ ...trainingForm, description: e.target.value })}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "9px 12px",
                  borderRadius: 7,
                  border: `1px solid ${C.border}`,
                  fontSize: 13.5,
                  color: C.ink,
                  resize: "vertical",
                }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 14, borderTop: `1px solid ${C.border}` }}>
              <Button variant="outline" onClick={() => setIsTrainingModalOpen(false)}>
                Cancel
              </Button>
              <Button variant="teal" type="submit" disabled={submitting}>
                {submitting ? "Scheduling..." : "Schedule Program"}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* ═══════════════════════════════════════════════════════════════════════
          MODAL: DELETE CONFIRMATION
         ═══════════════════════════════════════════════════════════════════════ */}
      {deletingReviewId && (
        <Modal
          title="Delete Performance Review?"
          onClose={() => setDeletingReviewId(null)}
          width={420}
        >
          <div style={{ color: C.slate, fontSize: 13.5, lineHeight: 1.6, marginBottom: 20 }}>
            Are you sure you want to permanently delete this performance review? This action cannot be undone.
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <Button variant="outline" onClick={() => setDeletingReviewId(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteReview} disabled={submitting}>
              {submitting ? "Deleting..." : "Confirm Delete"}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
