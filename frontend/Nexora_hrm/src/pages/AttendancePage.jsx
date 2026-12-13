import React, { useState, useEffect } from "react";
import {
  Clock, CheckCircle2, AlertTriangle, AlertCircle, RefreshCw, CheckCheck,
  Users, Calendar, Search, Edit3, X, Save, Filter, Building2, RotateCcw,
  Sun, Moon
} from "lucide-react";
import { C } from "../constants/theme";
import { statusTone } from "../utils/helpers";
import { Card, PageHeader, Table, Avatar, Pill, Button, EmptyState } from "../components/ui";
import { useToast } from "../context/ToastContext";
import {
  fetchAttendance, correctAttendance, updateAttendanceStatus,
  bulkMarkAttendance, fetchAttendanceSummary
} from "../api/attendanceApi";
import { fetchDepartments } from "../api/departmentsApi";

// Timing options generated at 15-minute intervals covering 24 hours (96 times)
const TIMING_OPTIONS = (() => {
  const list = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 15) {
      const period = h >= 12 ? "PM" : "AM";
      const displayH = h % 12 === 0 ? 12 : h % 12;
      const hStr = String(displayH).padStart(2, "0");
      const mStr = String(m).padStart(2, "0");
      list.push(`${hStr}:${mStr} ${period}`);
    }
  }
  return list;
})();

const COMMON_CHECK_IN_TIMES = [
  "08:00 AM", "08:30 AM", "09:00 AM", "09:15 AM", "09:30 AM", "09:45 AM", "10:00 AM", "10:30 AM"
];

const COMMON_CHECK_OUT_TIMES = [
  "05:00 PM", "05:30 PM", "06:00 PM", "06:15 PM", "06:30 PM", "06:45 PM", "07:00 PM", "07:30 PM", "08:00 PM"
];

function parseTimeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== "string") return null;
  const s = timeStr.trim();
  if (s === "" || s === "--") return null;

  const match = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?(?:\s*([AaPp][Mm]))?$/);
  if (!match) return null;

  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3] ? match[3].toUpperCase() : null;

  if (period) {
    if (period === "PM" && hours < 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;
  }
  return hours * 60 + minutes;
}

function calculateWorkingHours(checkInStr, checkOutStr) {
  const inMin = parseTimeToMinutes(checkInStr);
  const outMin = parseTimeToMinutes(checkOutStr);
  if (inMin === null || outMin === null) return "--";

  let diff = outMin - inMin;
  if (diff < 0) {
    diff += 24 * 60;
  }
  const h = Math.floor(diff / 60);
  const m = diff % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

function getPeriod(timeStr) {
  if (!timeStr || typeof timeStr !== "string") return null;
  const m = timeStr.trim().match(/([AaPp][Mm])$/i);
  return m ? m[1].toUpperCase() : null;
}

function setPeriod(timeStr, targetPeriod, defaultBase = "09:00") {
  if (!timeStr || timeStr.trim() === "" || timeStr.trim() === "--") {
    return `${defaultBase} ${targetPeriod}`;
  }
  const s = timeStr.trim();
  if (/[AaPp][Mm]$/i.test(s)) {
    return s.replace(/[AaPp][Mm]$/i, targetPeriod);
  }
  return `${s} ${targetPeriod}`;
}

export default function AttendancePage() {
  const toast = useToast();
  const [attendance, setAttendance]   = useState([]);
  const [summaryData, setSummaryData] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading]         = useState(true);
  const [refreshing, setRefreshing]   = useState(false);

  // Filters
  const [dateFilter, setDateFilter]   = useState("today"); // today, yesterday, this_week, this_month, custom
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd]     = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [deptFilter, setDeptFilter]   = useState("All");
  const [search, setSearch]           = useState("");

  // Edit / Correction Modal state
  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm]       = useState({
    check_in: "",
    check_out: "",
    status: "Present",
    working_hours: "",
  });
  const [savingEdit, setSavingEdit]   = useState(false);

  const loadData = async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    else setRefreshing(true);
    try {
      const params = {
        date_range: dateFilter,
        all: "true",
      };
      if (dateFilter === "custom") {
        if (customStart) params.start_date = customStart;
        if (customEnd) params.end_date = customEnd;
      }
      if (statusFilter !== "All") params.status = statusFilter;
      if (deptFilter !== "All") params.department = deptFilter;
      if (search) params.search = search;

      const [attRes, sumRes, deptRes] = await Promise.allSettled([
        fetchAttendance(params),
        fetchAttendanceSummary(params),
        departments.length === 0 ? fetchDepartments() : Promise.resolve(null),
      ]);

      if (attRes.status === "fulfilled") {
        const items = Array.isArray(attRes.value) ? attRes.value : attRes.value?.results || [];
        setAttendance(items);
      }
      if (sumRes.status === "fulfilled" && sumRes.value) {
        setSummaryData(sumRes.value);
      }
      if (deptRes.status === "fulfilled" && deptRes.value) {
        const dList = Array.isArray(deptRes.value) ? deptRes.value : deptRes.value?.results || [];
        setDepartments(dList);
      }
    } catch (err) {
      console.warn("Attendance load error:", err);
      toast(err?.message || "Failed to load attendance", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [dateFilter, statusFilter, deptFilter]);

  const handleApplyCustom = (e) => {
    e.preventDefault();
    if (!customStart || !customEnd) {
      toast("Please select both start and end dates", "warning");
      return;
    }
    setDateFilter("custom");
    loadData();
  };

  const handleOpenEdit = (item) => {
    setEditingItem(item);
    const ci = item.checkIn || item.check_in || "09:30 AM";
    const co = item.checkOut || item.check_out || "--";
    let wh = item.workingHours || item.working_hours;
    if (!wh || wh === "--" || wh.trim() === "") {
      const computed = calculateWorkingHours(ci, co);
      wh = computed !== "--" ? computed : (wh || "--");
    }
    setEditForm({
      check_in: ci,
      check_out: co,
      status: item.status || "Present",
      working_hours: wh,
    });
  };

  const handleCloseEdit = () => {
    setEditingItem(null);
    setEditForm({ check_in: "", check_out: "", status: "Present", working_hours: "" });
  };

  const handleUpdateCheckIn = (newVal) => {
    setEditForm((prev) => {
      const nextIn = newVal;
      const nextWh = calculateWorkingHours(nextIn, prev.check_out);
      return {
        ...prev,
        check_in: nextIn,
        working_hours: nextWh !== "--" ? nextWh : prev.working_hours,
      };
    });
  };

  const handleUpdateCheckOut = (newVal) => {
    setEditForm((prev) => {
      const nextOut = newVal;
      const nextWh = calculateWorkingHours(prev.check_in, nextOut);
      return {
        ...prev,
        check_out: nextOut,
        working_hours: nextWh,
      };
    });
  };

  const handleToggleCheckInPeriod = (targetPeriod) => {
    const nextIn = setPeriod(editForm.check_in, targetPeriod, "09:00");
    handleUpdateCheckIn(nextIn);
  };

  const handleToggleCheckOutPeriod = (targetPeriod) => {
    const nextOut = setPeriod(editForm.check_out, targetPeriod, "06:30");
    handleUpdateCheckOut(nextOut);
  };

  const handleStatusChange = (newStatus) => {
    setEditForm((prev) => {
      if (newStatus === "Absent" || newStatus === "Leave") {
        return {
          ...prev,
          status: newStatus,
          check_in: "--",
          check_out: "--",
          working_hours: "--",
        };
      }
      let ci = prev.check_in;
      let co = prev.check_out;
      if (ci === "--" || !ci) {
        ci = newStatus === "Late" ? "10:30 AM" : "09:30 AM";
      }
      if (co === "--" || !co) {
        co = newStatus === "Half-Day" ? "01:30 PM" : "06:30 PM";
      }
      return {
        ...prev,
        status: newStatus,
        check_in: ci,
        check_out: co,
        working_hours: calculateWorkingHours(ci, co),
      };
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    setSavingEdit(true);
    try {
      let finalWh = editForm.working_hours ? editForm.working_hours.trim() : "";
      if (!finalWh || finalWh === "--") {
        const autoWh = calculateWorkingHours(editForm.check_in, editForm.check_out);
        if (autoWh !== "--") finalWh = autoWh;
      }
      const payload = {
        check_in: editForm.check_in ? editForm.check_in.trim() : "--",
        check_out: editForm.check_out ? editForm.check_out.trim() : "--",
        status: editForm.status,
        working_hours: finalWh || "--",
      };
      const res = await correctAttendance(editingItem.id, payload);
      setAttendance((prev) =>
        prev.map((a) => (a.id === editingItem.id ? { ...a, ...res } : a))
      );
      toast(`Corrected attendance for ${editingItem.name || "employee"}`, "success");
      handleCloseEdit();
      // Background reload summary counts
      loadData(true);
    } catch (err) {
      toast(err?.message || "Failed to save correction", "error");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleQuickStatusChange = async (item, newStatus) => {
    try {
      const res = await updateAttendanceStatus(item.id, newStatus);
      setAttendance((prev) =>
        prev.map((a) => (a.id === item.id ? { ...a, status: newStatus } : a))
      );
      toast(`Updated status to ${newStatus}`, "success");
      loadData(true);
    } catch (err) {
      toast(err?.message || "Failed to update status", "error");
    }
  };

  const handleBulkPresent = async () => {
    try {
      const res = await bulkMarkAttendance("Present");
      toast(res?.detail || "All staff marked as Present today!", "success");
      await loadData(true);
    } catch (err) {
      toast("Failed to update all staff attendance", "error");
    }
  };

  // Compute live counters
  const counts = {
    Present: attendance.filter((a) => a.status === "Present").length,
    Absent: attendance.filter((a) => a.status === "Absent").length,
    Late: attendance.filter((a) => a.status === "Late").length,
    "Half-Day": attendance.filter((a) => a.status === "Half-Day").length,
    "On Leave": attendance.filter((a) => a.status === "Leave" || a.status === "On Leave").length,
  };

  // In-memory search filtering
  const filtered = attendance.filter((a) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (a.name || "").toLowerCase().includes(q) ||
      (a.employeeId || a.employee_code || "").toLowerCase().includes(q) ||
      (a.department || a.department_name || "").toLowerCase().includes(q) ||
      (a.date || "").toLowerCase().includes(q)
    );
  });

  const activeDateLabel = {
    today: "Today's Attendance",
    yesterday: "Yesterday's Attendance",
    this_week: "This Week's Attendance",
    this_month: "This Month's Attendance",
    custom: `Custom Range (${customStart || "Start"} to ${customEnd || "End"})`,
  }[dateFilter];

  if (loading && attendance.length === 0) {
    return (
      <div style={{ padding: 60, textAlign: "center", color: C.slate, fontFamily: "Inter, sans-serif" }}>
        <RefreshCw size={28} className="spin" style={{ margin: "0 auto 14px", color: C.teal, display: "block" }} />
        <p style={{ fontWeight: 600, color: C.ink, margin: "0 0 4px" }}>Loading Staff Attendance Records...</p>
        <span style={{ fontSize: 13 }}>Fetching real-time check-in and checkout database records</span>
      </div>
    );
  }

  return (
    <div className="page-enter">
      <PageHeader
        title="Admin Attendance Management"
        subtitle={`Real-time organization-wide attendance & shift monitoring — ${activeDateLabel}`}
        action={
          <div style={{ display: "flex", gap: 10 }}>
            <Button
              variant="teal"
              icon={CheckCheck}
              small
              onClick={handleBulkPresent}
            >
              Mark All Present
            </Button>
            <Button
              variant="outline"
              icon={RefreshCw}
              small
              disabled={refreshing}
              onClick={() => loadData(true)}
            >
              {refreshing ? "Refreshing..." : "Refresh"}
            </Button>
          </div>
        }
      />

      {/* SUMMARY STAT CARDS */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 14, marginBottom: 20 }}>
        <Card accent={C.teal}>
          <div style={{ fontSize: 12.5, color: C.slate, fontWeight: 600, marginBottom: 6, display: "flex", justifyContent: "space-between" }}>
            <span>Present</span>
            <CheckCircle2 size={16} color={C.teal} />
          </div>
          <div style={{ fontFamily: "Sora, sans-serif", fontSize: 28, fontWeight: 800, color: C.ink }}>
            {counts.Present}
          </div>
          <span style={{ fontSize: 11.5, color: C.slateLight }}>On-time punches</span>
        </Card>

        <Card accent={C.coral}>
          <div style={{ fontSize: 12.5, color: C.slate, fontWeight: 600, marginBottom: 6, display: "flex", justifyContent: "space-between" }}>
            <span>Absent</span>
            <AlertCircle size={16} color={C.coral} />
          </div>
          <div style={{ fontFamily: "Sora, sans-serif", fontSize: 28, fontWeight: 800, color: C.coral }}>
            {counts.Absent}
          </div>
          <span style={{ fontSize: 11.5, color: C.slateLight }}>No punch recorded</span>
        </Card>

        <Card accent={C.amber}>
          <div style={{ fontSize: 12.5, color: C.slate, fontWeight: 600, marginBottom: 6, display: "flex", justifyContent: "space-between" }}>
            <span>Late Check-Ins</span>
            <AlertTriangle size={16} color={C.amber} />
          </div>
          <div style={{ fontFamily: "Sora, sans-serif", fontSize: 28, fontWeight: 800, color: C.amber }}>
            {counts.Late}
          </div>
          <span style={{ fontSize: 11.5, color: C.slateLight }}>After 09:45 AM</span>
        </Card>

        <Card accent="#D97706">
          <div style={{ fontSize: 12.5, color: C.slate, fontWeight: 600, marginBottom: 6, display: "flex", justifyContent: "space-between" }}>
            <span>Half-Day</span>
            <Clock size={16} color="#D97706" />
          </div>
          <div style={{ fontFamily: "Sora, sans-serif", fontSize: 28, fontWeight: 800, color: "#D97706" }}>
            {counts["Half-Day"]}
          </div>
          <span style={{ fontSize: 11.5, color: C.slateLight }}>Under 4.5 hours</span>
        </Card>

        <Card accent={C.blue}>
          <div style={{ fontSize: 12.5, color: C.slate, fontWeight: 600, marginBottom: 6, display: "flex", justifyContent: "space-between" }}>
            <span>On Leave</span>
            <Calendar size={16} color={C.blue} />
          </div>
          <div style={{ fontFamily: "Sora, sans-serif", fontSize: 28, fontWeight: 800, color: C.blue }}>
            {counts["On Leave"]}
          </div>
          <span style={{ fontSize: 11.5, color: C.slateLight }}>Approved leave sync</span>
        </Card>
      </div>

      {/* FILTER CONTROLS BAR */}
      <Card style={{ padding: "16px 20px", marginBottom: 18 }}>
        {/* Date Filter Tabs */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: C.slate, textTransform: "uppercase", letterSpacing: "0.05em", marginRight: 4 }}>
              Date Range:
            </span>
            {[
              { id: "today", label: "Today" },
              { id: "yesterday", label: "Yesterday" },
              { id: "this_week", label: "This Week" },
              { id: "this_month", label: "This Month" },
              { id: "custom", label: "Custom Range" },
            ].map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDateFilter(d.id)}
                style={{
                  padding: "6px 14px",
                  borderRadius: 6,
                  border: dateFilter === d.id ? `1px solid ${C.ink}` : `1px solid ${C.border}`,
                  background: dateFilter === d.id ? C.ink : "#fff",
                  color: dateFilter === d.id ? "#fff" : C.slate,
                  fontWeight: 600,
                  fontSize: 12.5,
                  cursor: "pointer",
                  fontFamily: "Inter, sans-serif",
                  transition: "all 0.15s ease",
                }}
              >
                {d.label}
              </button>
            ))}
          </div>

          {/* Quick Search */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, border: `1px solid ${C.border}`, borderRadius: 8, padding: "6px 12px", background: C.canvas, minWidth: 220 }}>
            <Search size={14} color={C.slate} />
            <input
              type="text"
              placeholder="Search employee, ID, dept..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                border: "none",
                background: "transparent",
                outline: "none",
                fontSize: 13,
                color: C.ink,
                width: "100%",
                fontFamily: "Inter, sans-serif",
              }}
            />
          </div>
        </div>

        {/* Custom Date Form (if custom selected) */}
        {dateFilter === "custom" && (
          <form onSubmit={handleApplyCustom} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0 12px", borderTop: `1px dashed ${C.border}`, flexWrap: "wrap" }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.slate }}>Start Date:</span>
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              style={{ padding: "6px 10px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 12.5, color: C.ink }}
            />
            <span style={{ fontSize: 12, fontWeight: 600, color: C.slate }}>End Date:</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              style={{ padding: "6px 10px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 12.5, color: C.ink }}
            />
            <Button type="submit" variant="teal" small>
              Apply Filter
            </Button>
          </form>
        )}

        {/* Dropdowns row: Status & Department */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, paddingTop: 12, borderTop: `1px solid ${C.border}`, flexWrap: "wrap" }}>
          {/* Status Filter */}
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.slate }}>Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{ padding: "6px 12px", borderRadius: 6, border: `1px solid ${C.border}`, background: "#fff", fontSize: 12.5, color: C.ink, fontFamily: "Inter, sans-serif" }}
            >
              <option value="All">All Statuses</option>
              <option value="Present">Present</option>
              <option value="Absent">Absent</option>
              <option value="Late">Late</option>
              <option value="Half-Day">Half-Day</option>
              <option value="Leave">On Leave</option>
            </select>
          </div>

          {/* Department Filter */}
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.slate }}>Department:</span>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              style={{ padding: "6px 12px", borderRadius: 6, border: `1px solid ${C.border}`, background: "#fff", fontSize: 12.5, color: C.ink, fontFamily: "Inter, sans-serif" }}
            >
              <option value="All">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.name}>{d.name}</option>
              ))}
            </select>
          </div>

          {(statusFilter !== "All" || deptFilter !== "All" || search) && (
            <Button
              variant="ghost"
              small
              onClick={() => {
                setStatusFilter("All");
                setDeptFilter("All");
                setSearch("");
              }}
            >
              Clear Filters
            </Button>
          )}
        </div>
      </Card>

      {/* ATTENDANCE RECORDS TABLE */}
      <Card style={{ padding: 0 }}>
        <Table
          columns={["Employee", "Employee ID", "Department", "Date", "Check In", "Check Out", "Working Hours", "Status", "Actions"]}
          rows={filtered}
          renderRow={(row) => {
            const ci = row.checkIn || row.check_in || "--";
            const co = row.checkOut || row.check_out || "--";
            const wh = row.workingHours || row.working_hours || "--";
            const code = row.employeeId || row.employee_code || "EMP";
            const dept = row.department || row.department_name || "General";

            return (
              <tr key={row.id} className="hoverable" style={{ borderBottom: `1px solid ${C.border}` }}>
                <td style={{ padding: "12px 14px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <Avatar name={row.name || "Employee"} size={32} />
                    <span style={{ fontWeight: 600, color: C.ink, fontSize: 13.5 }}>{row.name || "Employee"}</span>
                  </div>
                </td>
                <td style={{ padding: "12px 14px", color: C.slate, fontFamily: "IBM Plex Mono, monospace", fontSize: 12.5 }}>
                  {code}
                </td>
                <td style={{ padding: "12px 14px", color: C.slate, fontSize: 13 }}>
                  {dept}
                </td>
                <td style={{ padding: "12px 14px", color: C.ink, fontWeight: 500, fontSize: 13 }}>
                  {row.date}
                </td>
                <td style={{ padding: "12px 14px", color: C.slate, fontFamily: "IBM Plex Mono, monospace", fontSize: 12.5 }}>
                  {ci}
                </td>
                <td style={{ padding: "12px 14px", color: C.slate, fontFamily: "IBM Plex Mono, monospace", fontSize: 12.5 }}>
                  {co}
                </td>
                <td style={{ padding: "12px 14px", color: C.ink, fontFamily: "IBM Plex Mono, monospace", fontWeight: 600, fontSize: 12.5 }}>
                  {wh}
                </td>
                <td style={{ padding: "12px 14px" }}>
                  <Pill tone={statusTone(row.status)}>{row.status}</Pill>
                </td>
                <td style={{ padding: "12px 14px" }}>
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(row)}
                    title="Correct attendance record"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "5px 10px",
                      borderRadius: 6,
                      border: `1px solid ${C.border}`,
                      background: "#fff",
                      color: C.ink,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                      fontFamily: "Inter, sans-serif",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <Edit3 size={13} color={C.teal} />
                    <span>Correct</span>
                  </button>
                </td>
              </tr>
            );
          }}
        />
        {filtered.length === 0 && (
          <EmptyState text="No attendance records match your active date range or search criteria." />
        )}
      </Card>

      {/* CORRECTION / EDIT MODAL */}
      {editingItem && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.5)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 16,
              maxWidth: 520,
              width: "100%",
              maxHeight: "92vh",
              overflowY: "auto",
              padding: "24px 26px",
              boxShadow: "0 24px 48px rgba(0,0,0,0.2)",
              border: `1px solid ${C.border}`,
              animation: "fadeIn 0.2s ease",
            }}
          >
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 18 }}>
              <div>
                <h3 style={{ fontFamily: "Sora, sans-serif", fontSize: 18, fontWeight: 700, color: C.ink, margin: "0 0 4px" }}>
                  Correct Attendance Record
                </h3>
                <p style={{ margin: 0, fontSize: 12.5, color: C.slate }}>
                  Adjusting log for <strong>{editingItem.name}</strong> ({editingItem.employeeId || editingItem.employee_code || "EMP"}) on <strong>{editingItem.date}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseEdit}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: C.slateLight, padding: 4 }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEdit}>
              <div style={{ display: "flex", flexDirection: "column", gap: 16, marginBottom: 22 }}>
                {/* Status Selection */}
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                    Attendance Status:
                  </label>
                  <select
                    value={editForm.status}
                    onChange={(e) => handleStatusChange(e.target.value)}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13, color: C.ink, background: "#f8fafc" }}
                  >
                    <option value="Present">Present</option>
                    <option value="Late">Late</option>
                    <option value="Half-Day">Half-Day</option>
                    <option value="Absent">Absent</option>
                    <option value="Leave">On Leave</option>
                    <option value="WFH">Work From Home</option>
                  </select>
                  {/* Quick Status Chips */}
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
                    {["Present", "Late", "Half-Day", "Absent", "Leave"].map((st) => (
                      <button
                        key={`st-chip-${st}`}
                        type="button"
                        onClick={() => handleStatusChange(st)}
                        style={{
                          padding: "3px 9px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: editForm.status === st ? 700 : 500,
                          background: editForm.status === st ? `${C.teal}18` : "#f1f5f9",
                          color: editForm.status === st ? C.teal : C.slate,
                          border: `1px solid ${editForm.status === st ? C.teal : "#e2e8f0"}`,
                          cursor: "pointer",
                        }}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Check-In Time */}
                <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: 10, border: `1px solid ${C.border}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: C.ink }}>
                      <Sun size={14} color="#f59e0b" />
                      Check-In Time:
                    </label>
                    <span style={{ fontSize: 11, color: C.slateLight }}>12-Hour Format</span>
                  </div>

                  {/* Input + AM/PM Toggle Buttons */}
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input
                      type="text"
                      placeholder="e.g. 09:30 AM"
                      value={editForm.check_in}
                      onChange={(e) => handleUpdateCheckIn(e.target.value)}
                      style={{
                        flex: 1,
                        padding: "8px 12px",
                        borderRadius: 8,
                        border: `1px solid ${C.border}`,
                        fontSize: 13.5,
                        color: C.ink,
                        fontFamily: "IBM Plex Mono, monospace",
                        fontWeight: 600,
                        background: "#fff",
                      }}
                    />
                    {/* AM / PM Buttons */}
                    <div style={{ display: "inline-flex", borderRadius: 8, overflow: "hidden", border: `1px solid ${C.border}` }}>
                      <button
                        type="button"
                        onClick={() => handleToggleCheckInPeriod("AM")}
                        style={{
                          padding: "8px 14px",
                          fontSize: 12,
                          fontWeight: 700,
                          border: "none",
                          cursor: "pointer",
                          background: getPeriod(editForm.check_in) === "AM" ? C.teal : "#fff",
                          color: getPeriod(editForm.check_in) === "AM" ? "#fff" : C.slate,
                          transition: "all 0.15s ease",
                        }}
                      >
                        AM
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleCheckInPeriod("PM")}
                        style={{
                          padding: "8px 14px",
                          fontSize: 12,
                          fontWeight: 700,
                          border: "none",
                          borderLeft: `1px solid ${C.border}`,
                          cursor: "pointer",
                          background: getPeriod(editForm.check_in) === "PM" ? C.teal : "#fff",
                          color: getPeriod(editForm.check_in) === "PM" ? "#fff" : C.slate,
                          transition: "all 0.15s ease",
                        }}
                      >
                        PM
                      </button>
                    </div>
                  </div>

                  {/* Direct Timing List Dropdown */}
                  <div style={{ marginTop: 8 }}>
                    <select
                      value={TIMING_OPTIONS.includes(editForm.check_in) ? editForm.check_in : ""}
                      onChange={(e) => {
                        if (e.target.value) handleUpdateCheckIn(e.target.value);
                      }}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: `1px solid ${C.border}`,
                        fontSize: 12,
                        color: C.ink,
                        background: "#fff",
                        cursor: "pointer",
                      }}
                    >
                      <option value="">⏱ Direct Select Check-In Time from List...</option>
                      <optgroup label="⭐ Common Office Check-In Times">
                        {COMMON_CHECK_IN_TIMES.map((t) => (
                          <option key={`ci-com-${t}`} value={t}>{t}</option>
                        ))}
                      </optgroup>
                      <optgroup label="🌅 Morning Timings (AM)">
                        {TIMING_OPTIONS.filter((t) => t.endsWith("AM")).map((t) => (
                          <option key={`ci-am-${t}`} value={t}>{t}</option>
                        ))}
                      </optgroup>
                      <optgroup label="🌇 Afternoon / Evening Timings (PM)">
                        {TIMING_OPTIONS.filter((t) => t.endsWith("PM")).map((t) => (
                          <option key={`ci-pm-${t}`} value={t}>{t}</option>
                        ))}
                      </optgroup>
                    </select>
                  </div>

                  {/* Quick Preset Buttons */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 7, alignItems: "center" }}>
                    <span style={{ fontSize: 11, color: C.slateLight, marginRight: 2 }}>Quick:</span>
                    {["08:30 AM", "09:00 AM", "09:30 AM", "10:00 AM"].map((preset) => (
                      <button
                        key={`qci-${preset}`}
                        type="button"
                        onClick={() => handleUpdateCheckIn(preset)}
                        style={{
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: editForm.check_in === preset ? 700 : 500,
                          background: editForm.check_in === preset ? `${C.teal}18` : "#fff",
                          color: editForm.check_in === preset ? C.teal : C.slate,
                          border: `1px solid ${editForm.check_in === preset ? C.teal : C.border}`,
                          cursor: "pointer",
                        }}
                      >
                        {preset}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleUpdateCheckIn("--")}
                      style={{
                        padding: "3px 8px",
                        borderRadius: 6,
                        fontSize: 11,
                        background: "#fff",
                        color: C.slateLight,
                        border: "1px dashed #cbd5e1",
                        cursor: "pointer",
                      }}
                    >
                      -- Clear
                    </button>
                  </div>
                </div>

                {/* Check-Out Time */}
                <div style={{ background: "#f8fafc", padding: "12px 14px", borderRadius: 10, border: `1px solid ${C.border}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: C.ink }}>
                      <Moon size={14} color="#6366f1" />
                      Check-Out Time:
                    </label>
                    <span style={{ fontSize: 11, color: C.slateLight }}>12-Hour Format</span>
                  </div>

                  {/* Input + AM/PM Toggle Buttons */}
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <input
                      type="text"
                      placeholder="e.g. 06:30 PM (or --)"
                      value={editForm.check_out}
                      onChange={(e) => handleUpdateCheckOut(e.target.value)}
                      style={{
                        flex: 1,
                        padding: "8px 12px",
                        borderRadius: 8,
                        border: `1px solid ${C.border}`,
                        fontSize: 13.5,
                        color: C.ink,
                        fontFamily: "IBM Plex Mono, monospace",
                        fontWeight: 600,
                        background: "#fff",
                      }}
                    />
                    {/* AM / PM Buttons */}
                    <div style={{ display: "inline-flex", borderRadius: 8, overflow: "hidden", border: `1px solid ${C.border}` }}>
                      <button
                        type="button"
                        onClick={() => handleToggleCheckOutPeriod("AM")}
                        style={{
                          padding: "8px 14px",
                          fontSize: 12,
                          fontWeight: 700,
                          border: "none",
                          cursor: "pointer",
                          background: getPeriod(editForm.check_out) === "AM" ? C.teal : "#fff",
                          color: getPeriod(editForm.check_out) === "AM" ? "#fff" : C.slate,
                          transition: "all 0.15s ease",
                        }}
                      >
                        AM
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleCheckOutPeriod("PM")}
                        style={{
                          padding: "8px 14px",
                          fontSize: 12,
                          fontWeight: 700,
                          border: "none",
                          borderLeft: `1px solid ${C.border}`,
                          cursor: "pointer",
                          background: getPeriod(editForm.check_out) === "PM" ? C.teal : "#fff",
                          color: getPeriod(editForm.check_out) === "PM" ? "#fff" : C.slate,
                          transition: "all 0.15s ease",
                        }}
                      >
                        PM
                      </button>
                    </div>
                  </div>

                  {/* Direct Timing List Dropdown */}
                  <div style={{ marginTop: 8 }}>
                    <select
                      value={TIMING_OPTIONS.includes(editForm.check_out) ? editForm.check_out : editForm.check_out === "--" ? "--" : ""}
                      onChange={(e) => {
                        if (e.target.value) handleUpdateCheckOut(e.target.value);
                      }}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        borderRadius: 6,
                        border: `1px solid ${C.border}`,
                        fontSize: 12,
                        color: C.ink,
                        background: "#fff",
                        cursor: "pointer",
                      }}
                    >
                      <option value="">⏱ Direct Select Check-Out Time from List...</option>
                      <option value="--">-- Not Checked Out (Clear)</option>
                      <optgroup label="⭐ Common Office Check-Out Times">
                        {COMMON_CHECK_OUT_TIMES.map((t) => (
                          <option key={`co-com-${t}`} value={t}>{t}</option>
                        ))}
                      </optgroup>
                      <optgroup label="🌇 Afternoon / Evening Timings (PM)">
                        {TIMING_OPTIONS.filter((t) => t.endsWith("PM")).map((t) => (
                          <option key={`co-pm-${t}`} value={t}>{t}</option>
                        ))}
                      </optgroup>
                      <optgroup label="🌅 Morning Timings (AM)">
                        {TIMING_OPTIONS.filter((t) => t.endsWith("AM")).map((t) => (
                          <option key={`co-am-${t}`} value={t}>{t}</option>
                        ))}
                      </optgroup>
                    </select>
                  </div>

                  {/* Quick Preset Buttons */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5, marginTop: 7, alignItems: "center" }}>
                    <span style={{ fontSize: 11, color: C.slateLight, marginRight: 2 }}>Quick:</span>
                    {["05:00 PM", "05:30 PM", "06:00 PM", "06:30 PM", "07:00 PM"].map((preset) => (
                      <button
                        key={`qco-${preset}`}
                        type="button"
                        onClick={() => handleUpdateCheckOut(preset)}
                        style={{
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: editForm.check_out === preset ? 700 : 500,
                          background: editForm.check_out === preset ? `${C.teal}18` : "#fff",
                          color: editForm.check_out === preset ? C.teal : C.slate,
                          border: `1px solid ${editForm.check_out === preset ? C.teal : C.border}`,
                          cursor: "pointer",
                        }}
                      >
                        {preset}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleUpdateCheckOut("--")}
                      style={{
                        padding: "3px 8px",
                        borderRadius: 6,
                        fontSize: 11,
                        background: "#fff",
                        color: C.coral || "#ef4444",
                        border: "1px dashed #fca5a5",
                        cursor: "pointer",
                      }}
                    >
                      -- Clear
                    </button>
                  </div>
                </div>

                {/* Auto-Counted Working Hours Banner */}
                <div
                  style={{
                    background: editForm.working_hours && editForm.working_hours !== "--" ? "#f0fdf4" : "#f8fafc",
                    border: `1px solid ${editForm.working_hours && editForm.working_hours !== "--" ? "#86efac" : C.border}`,
                    borderRadius: 10,
                    padding: "12px 16px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    boxShadow: editForm.working_hours && editForm.working_hours !== "--" ? "0 2px 8px rgba(34, 197, 94, 0.08)" : "none",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: "50%",
                        background: editForm.working_hours && editForm.working_hours !== "--" ? "#dcfce7" : "#e2e8f0",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: editForm.working_hours && editForm.working_hours !== "--" ? "#16a34a" : C.slate,
                      }}
                    >
                      <Clock size={18} />
                    </div>
                    <div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: editForm.working_hours && editForm.working_hours !== "--" ? "#14532d" : C.ink }}>
                        Counted Working Hours:
                      </div>
                      <div style={{ fontSize: 11, color: editForm.working_hours && editForm.working_hours !== "--" ? "#166534" : C.slateLight }}>
                        {editForm.check_in && editForm.check_out && editForm.check_out !== "--"
                          ? `Auto-calculated: ${editForm.check_in} → ${editForm.check_out}`
                          : "Set Check-In & Check-Out to count hours"}
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      fontFamily: "IBM Plex Mono, monospace",
                      fontSize: 17,
                      fontWeight: 800,
                      color: editForm.working_hours && editForm.working_hours !== "--" ? "#15803d" : C.slate,
                      background: "#fff",
                      padding: "5px 12px",
                      borderRadius: 8,
                      border: `1px solid ${editForm.working_hours && editForm.working_hours !== "--" ? "#bbf7d0" : C.border}`,
                      letterSpacing: "0.5px",
                    }}
                  >
                    {editForm.working_hours || "--"}
                  </div>
                </div>

                {/* Logged Working Hours Field (Sync / Manual) */}
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: C.slate }}>
                      Working Hours (to save in database):
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        const computed = calculateWorkingHours(editForm.check_in, editForm.check_out);
                        setEditForm((f) => ({ ...f, working_hours: computed }));
                      }}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: C.teal,
                        fontSize: 11.5,
                        fontWeight: 600,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <RotateCcw size={12} />
                      Recalculate Hours
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="e.g. 9h 00m (or --)"
                    value={editForm.working_hours}
                    onChange={(e) => setEditForm((f) => ({ ...f, working_hours: e.target.value }))}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: `1px solid ${C.border}`,
                      fontSize: 13,
                      color: C.ink,
                      fontFamily: "IBM Plex Mono, monospace",
                      background: "#fff",
                    }}
                  />
                </div>
              </div>

              {/* Action buttons */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <Button type="button" variant="outline" small onClick={handleCloseEdit}>
                  Cancel
                </Button>
                <Button type="submit" variant="teal" icon={Save} small disabled={savingEdit}>
                  {savingEdit ? "Saving Changes..." : "Save Correction in DB"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
