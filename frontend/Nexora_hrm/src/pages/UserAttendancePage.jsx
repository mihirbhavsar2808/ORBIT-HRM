import React, { useState, useEffect } from "react";
import {
  Clock, CalendarCheck, CheckCircle2, AlertTriangle, AlertCircle,
  Calendar, Search, RefreshCw, LogIn, LogOut, ArrowRight, ShieldCheck, CheckCheck
} from "lucide-react";
import { C } from "../constants/theme";
import { statusTone } from "../utils/helpers";
import { Card, PageHeader, Table, Pill, Button, EmptyState } from "../components/ui";
import { useToast } from "../context/ToastContext";
import { getCurrentStoredUser } from "../api/auth";
import { fetchMyAttendance, checkIn, checkOut } from "../api/attendanceApi";

export default function UserAttendancePage() {
  const toast = useToast();
  const user = getCurrentStoredUser();
  const empName = user?.employee?.name || user?.full_name || "Employee";
  const empCode = user?.employee?.id || "EMP";

  const [attendanceData, setAttendanceData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);

  // Filters
  const [period, setPeriod] = useState("all"); // all, daily, weekly, monthly, custom
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [search, setSearch] = useState("");

  // Live Clock (IST)
  const [currentTime, setCurrentTime] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const loadAttendance = async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    else setRefreshing(true);
    try {
      const params = {};
      if (period === "custom") {
        if (startDate) params.start_date = startDate;
        if (endDate) params.end_date = endDate;
      } else if (period !== "all") {
        params.period = period;
      }
      if (search) params.search = search;

      const res = await fetchMyAttendance(params);
      setAttendanceData(res);
    } catch (err) {
      console.warn("Could not load employee attendance:", err);
      toast(err?.message || "Failed to load attendance records", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadAttendance();
  }, [period]);

  const handleCheckIn = async () => {
    setCheckingIn(true);
    try {
      const res = await checkIn();
      toast(res?.detail || "Checked in successfully!", "success");
      await loadAttendance(true);
    } catch (err) {
      toast(err?.message || "Check-in failed. Please try again.", "error");
    } finally {
      setCheckingIn(false);
    }
  };

  const handleCheckOut = async () => {
    setCheckingOut(true);
    try {
      const res = await checkOut();
      toast(res?.detail || "Checked out successfully!", "success");
      await loadAttendance(true);
    } catch (err) {
      toast(err?.message || "Check-out failed. Please try again.", "error");
    } finally {
      setCheckingOut(false);
    }
  };

  const handleApplyCustomRange = (e) => {
    e.preventDefault();
    setPeriod("custom");
    loadAttendance();
  };

  const handleResetFilters = () => {
    setPeriod("all");
    setStartDate("");
    setEndDate("");
    setSearch("");
  };

  const today = attendanceData?.today || {
    date: new Date().toISOString().split("T")[0],
    status: "Not Checked In",
    check_in: "--",
    check_out: "--",
    working_hours: "--",
    can_check_in: true,
    can_check_out: false,
    on_leave: false,
  };

  const stats = attendanceData?.stats || {
    present: 0,
    late: 0,
    half_day: 0,
    leave: 0,
    absent: 0,
    total_days: 0,
  };

  const rawRecords = attendanceData?.records || [];
  const records = rawRecords.filter((r) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (r.date || "").toLowerCase().includes(q) ||
      (r.status || "").toLowerCase().includes(q) ||
      (r.checkIn || r.check_in || "").toLowerCase().includes(q) ||
      (r.checkOut || r.check_out || "").toLowerCase().includes(q)
    );
  });

  const formattedLiveTime = currentTime.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  const formattedLiveDate = currentTime.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  if (loading && !attendanceData) {
    return (
      <div style={{ padding: 60, textAlign: "center", color: C.slate, fontFamily: "Inter, sans-serif" }}>
        <RefreshCw size={28} className="spin" style={{ margin: "0 auto 14px", color: C.teal, display: "block" }} />
        <p style={{ fontWeight: 600, color: C.ink, margin: "0 0 4px" }}>Loading Your Attendance Record...</p>
        <span style={{ fontSize: 13 }}>Fetching real-time database shift logs</span>
      </div>
    );
  }

  return (
    <div className="page-enter">
      <PageHeader
        title="My Attendance Record"
        subtitle={`Live biometric punch, real-time hours, and attendance logs for ${empName} (${empCode})`}
        action={
          <Button
            variant="outline"
            icon={RefreshCw}
            small
            disabled={refreshing}
            onClick={() => loadAttendance(true)}
          >
            {refreshing ? "Refreshing..." : "Refresh Records"}
          </Button>
        }
      />

      {/* TODAY'S LIVE PUNCH HERO CARD */}
      <Card style={{ padding: "22px 24px", marginBottom: 22, background: "#FFFFFF", border: `1px solid ${C.border}`, boxShadow: "0 4px 18px rgba(0,0,0,0.03)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 18, marginBottom: 20 }}>
          {/* Clock & Date Header */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
              <span style={{ display: "inline-block", width: 9, height: 9, borderRadius: "50%", background: "#10B981", animation: "pulse 2s infinite" }} />
              <span style={{ fontSize: 12, fontWeight: 700, color: C.slate, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Live IST Attendance Console
              </span>
            </div>
            <div style={{ fontFamily: "Sora, sans-serif", fontSize: 30, fontWeight: 800, color: C.ink, letterSpacing: "-0.02em" }}>
              {formattedLiveTime}
            </div>
            <div style={{ fontSize: 13.5, color: C.slate, marginTop: 2, display: "flex", alignItems: "center", gap: 6 }}>
              <Calendar size={14} color={C.slateLight} />
              <span>{formattedLiveDate}</span>
            </div>
          </div>

          {/* Action Buttons: Check-In & Check-Out */}
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <Button
              variant="teal"
              icon={LogIn}
              disabled={!today.can_check_in || checkingIn}
              onClick={handleCheckIn}
              style={{
                padding: "12px 22px",
                fontSize: 14,
                fontWeight: 700,
                boxShadow: today.can_check_in ? "0 4px 14px rgba(31, 138, 112, 0.28)" : "none",
                opacity: !today.can_check_in ? 0.6 : 1,
              }}
            >
              {checkingIn ? "Checking In..." : today.check_in && today.check_in !== "--" ? "Checked In" : "Check In"}
            </Button>

            <Button
              variant="ink"
              icon={LogOut}
              disabled={!today.can_check_out || checkingOut}
              onClick={handleCheckOut}
              style={{
                padding: "12px 22px",
                fontSize: 14,
                fontWeight: 700,
                boxShadow: today.can_check_out ? "0 4px 14px rgba(20, 33, 61, 0.2)" : "none",
                opacity: !today.can_check_out ? 0.6 : 1,
              }}
            >
              {checkingOut ? "Checking Out..." : today.check_out && today.check_out !== "--" ? "Checked Out" : "Check Out"}
            </Button>
          </div>
        </div>

        {/* Live Today Metrics Breakdown */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 14, padding: "16px 18px", background: C.canvas, borderRadius: 10, border: `1px solid ${C.border}` }}>
          <div>
            <span style={{ fontSize: 11.5, fontWeight: 600, color: C.slateLight, textTransform: "uppercase" }}>Check-In Time</span>
            <div style={{ fontFamily: "IBM Plex Mono, monospace", fontSize: 17, fontWeight: 700, color: C.ink, marginTop: 4 }}>
              {today.check_in || "--"}
            </div>
          </div>

          <div>
            <span style={{ fontSize: 11.5, fontWeight: 600, color: C.slateLight, textTransform: "uppercase" }}>Check-Out Time</span>
            <div style={{ fontFamily: "IBM Plex Mono, monospace", fontSize: 17, fontWeight: 700, color: C.ink, marginTop: 4 }}>
              {today.check_out || "--"}
            </div>
          </div>

          <div>
            <span style={{ fontSize: 11.5, fontWeight: 600, color: C.slateLight, textTransform: "uppercase" }}>Logged Working Hours</span>
            <div style={{ fontFamily: "IBM Plex Mono, monospace", fontSize: 17, fontWeight: 700, color: C.teal, marginTop: 4 }}>
              {today.working_hours || "--"}
            </div>
          </div>

          <div>
            <span style={{ fontSize: 11.5, fontWeight: 600, color: C.slateLight, textTransform: "uppercase" }}>Today's Status</span>
            <div style={{ marginTop: 4 }}>
              <Pill tone={statusTone(today.status)}>{today.status}</Pill>
            </div>
          </div>
        </div>

        {/* Informative Guidance */}
        <div style={{ marginTop: 12, display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: C.slateLight }}>
          <ShieldCheck size={14} color={C.teal} />
          <span>Shift timing: <strong>09:30 AM &ndash; 06:30 PM</strong> with a 15-minute grace period. Check-ins after 09:45 AM will mark as <strong>Late</strong>. Logged hours below 4.5h mark as <strong>Half-Day</strong>.</span>
        </div>
      </Card>

      {/* SUMMARY STAT CARDS */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 14, marginBottom: 20 }}>
        <Card accent={C.teal}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: C.slate }}>Days Present</span>
            <CheckCircle2 size={16} color={C.teal} />
          </div>
          <div style={{ fontFamily: "Sora, sans-serif", fontSize: 24, fontWeight: 700, color: C.ink }}>
            {stats.present} <span style={{ fontSize: 12, color: C.slateLight }}>/ {stats.total_days} logged</span>
          </div>
          <p style={{ margin: "4px 0 0", fontSize: 11.5, color: C.slateLight }}>
            {stats.total_days > 0 ? ((stats.present / stats.total_days) * 100).toFixed(1) + "% Attendance Rate" : "No records yet"}
          </p>
        </Card>

        <Card accent={C.amber}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: C.slate }}>Late Check-Ins</span>
            <AlertTriangle size={16} color={C.amber} />
          </div>
          <div style={{ fontFamily: "Sora, sans-serif", fontSize: 24, fontWeight: 700, color: C.amber }}>
            {stats.late}
          </div>
          <p style={{ margin: "4px 0 0", fontSize: 11.5, color: C.slateLight }}>Punched after 09:45 AM</p>
        </Card>

        <Card accent="#D97706">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: C.slate }}>Half-Day Records</span>
            <Clock size={16} color="#D97706" />
          </div>
          <div style={{ fontFamily: "Sora, sans-serif", fontSize: 24, fontWeight: 700, color: "#D97706" }}>
            {stats.half_day}
          </div>
          <p style={{ margin: "4px 0 0", fontSize: 11.5, color: C.slateLight }}>Worked under 4.5 hours</p>
        </Card>

        <Card accent={C.blue}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 6 }}>
            <span style={{ fontSize: 12.5, fontWeight: 600, color: C.slate }}>Approved Leaves</span>
            <CalendarCheck size={16} color={C.blue} />
          </div>
          <div style={{ fontFamily: "Sora, sans-serif", fontSize: 24, fontWeight: 700, color: C.blue }}>
            {stats.leave}
          </div>
          <p style={{ margin: "4px 0 0", fontSize: 11.5, color: C.slateLight }}>Synchronized with Leave Portal</p>
        </Card>
      </div>

      {/* FILTER & SEARCH BAR */}
      <Card style={{ padding: "14px 18px", marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 14 }}>
          {/* Quick Period Tabs */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[
              { id: "all", label: "All History" },
              { id: "daily", label: "Daily (Today)" },
              { id: "weekly", label: "Weekly (This Week)" },
              { id: "monthly", label: "Monthly (This Month)" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPeriod(t.id)}
                style={{
                  padding: "6px 14px",
                  borderRadius: 6,
                  border: period === t.id ? `1px solid ${C.ink}` : `1px solid ${C.border}`,
                  background: period === t.id ? C.ink : "#fff",
                  color: period === t.id ? "#fff" : C.slate,
                  fontWeight: 600,
                  fontSize: 12.5,
                  cursor: "pointer",
                  fontFamily: "Inter, sans-serif",
                  transition: "all 0.15s ease",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div style={{ flex: 1, maxWidth: 300, minWidth: 180, display: "flex", alignItems: "center", gap: 8, border: `1px solid ${C.border}`, borderRadius: 8, padding: "6px 12px", background: C.canvas }}>
            <Search size={14} color={C.slate} />
            <input
              type="text"
              placeholder="Search date or status..."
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

        {/* Custom Date Range Row */}
        <form onSubmit={handleApplyCustomRange} style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 12, paddingTop: 12, borderTop: `1px solid ${C.border}`, flexWrap: "wrap" }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: C.slate }}>Date Range:</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            style={{ padding: "6px 10px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 12.5, color: C.ink, fontFamily: "Inter, sans-serif" }}
          />
          <span style={{ fontSize: 12, color: C.slateLight }}>to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            style={{ padding: "6px 10px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 12.5, color: C.ink, fontFamily: "Inter, sans-serif" }}
          />
          <Button type="submit" variant="teal" small>
            Filter Range
          </Button>
          {(period !== "all" || startDate || endDate || search) && (
            <Button type="button" variant="ghost" small onClick={handleResetFilters}>
              Reset Filters
            </Button>
          )}
        </form>
      </Card>

      {/* ATTENDANCE HISTORY TABLE */}
      <Card style={{ padding: 0 }}>
        <Table
          columns={["Date", "Check In", "Check Out", "Working Hours", "Status"]}
          rows={records}
          renderRow={(row, idx) => {
            const ci = row.checkIn || row.check_in || "--";
            const co = row.checkOut || row.check_out || "--";
            const wh = row.workingHours || row.working_hours || "--";
            return (
              <tr key={row.id || idx} className="hoverable" style={{ borderBottom: `1px solid ${C.border}` }}>
                <td style={{ padding: "12px 16px", fontWeight: 600, color: C.ink, fontSize: 13 }}>
                  {row.date}
                </td>
                <td style={{ padding: "12px 16px", color: C.slate, fontFamily: "IBM Plex Mono, monospace", fontSize: 12.5 }}>
                  {ci}
                </td>
                <td style={{ padding: "12px 16px", color: C.slate, fontFamily: "IBM Plex Mono, monospace", fontSize: 12.5 }}>
                  {co}
                </td>
                <td style={{ padding: "12px 16px", color: C.ink, fontFamily: "IBM Plex Mono, monospace", fontWeight: 600, fontSize: 12.5 }}>
                  {wh}
                </td>
                <td style={{ padding: "12px 16px" }}>
                  <Pill tone={statusTone(row.status)}>
                    {row.status}
                  </Pill>
                </td>
              </tr>
            );
          }}
        />
        {records.length === 0 && (
          <EmptyState text="No attendance records found for this period." />
        )}
      </Card>
    </div>
  );
}
