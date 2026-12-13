import React, { useState, useEffect } from "react";
import {
  Check, XCircle, CalendarDays, RefreshCw, Search, AlertCircle,
  X, AlertTriangle, ShieldCheck, Clock
} from "lucide-react";
import { C } from "../constants/theme";
import { statusTone } from "../utils/helpers";
import { Card, PageHeader, Button, Table, Avatar, Pill, EmptyState } from "../components/ui";
import { useToast } from "../context/ToastContext";
import { fetchLeaves, approveLeaveRequest, rejectLeaveRequest } from "../api/leavesApi";
import { fetchDepartments } from "../api/departmentsApi";

export default function LeavePage() {
  const toast = useToast();
  const [leaves, setLeaves]             = useState([]);
  const [departments, setDepartments]   = useState([]);
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);
  const [actionInProgress, setActionInProgress] = useState(null);

  // Filters
  const [tab, setTab]                   = useState("All"); // All, Pending, Approved, Rejected
  const [search, setSearch]             = useState("");
  const [deptFilter, setDeptFilter]     = useState("All");
  const [startDate, setStartDate]       = useState("");
  const [endDate, setEndDate]           = useState("");

  // Reject Modal state
  const [rejectingItem, setRejectingItem] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [rejectError, setRejectError]   = useState("");

  const loadLeavesData = async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    else setRefreshing(true);
    try {
      const params = { page_size: "500" };
      if (tab !== "All") params.status = tab;
      if (deptFilter !== "All") params.department = deptFilter;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;
      if (search) params.search = search;

      const [leaveRes, deptRes] = await Promise.allSettled([
        fetchLeaves(params),
        departments.length === 0 ? fetchDepartments() : Promise.resolve(null),
      ]);

      if (leaveRes.status === "fulfilled") {
        const items = Array.isArray(leaveRes.value) ? leaveRes.value : leaveRes.value?.results || [];
        setLeaves(items);
      }
      if (deptRes.status === "fulfilled" && deptRes.value) {
        const dList = Array.isArray(deptRes.value) ? deptRes.value : deptRes.value?.results || [];
        setDepartments(dList);
      }
    } catch (err) {
      console.warn("Error fetching leave requests:", err);
      toast(err?.message || "Failed to load leave requests", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadLeavesData();
  }, [tab, deptFilter]);

  const handleApprove = async (item) => {
    if (!item || !item.id) return;
    setActionInProgress(item.id);
    try {
      await approveLeaveRequest(item.id);
      toast(`Leave request for ${item.name} approved successfully!`, "success");
      await loadLeavesData(true);
    } catch (err) {
      toast(err?.message || "Failed to approve leave request", "error");
    } finally {
      setActionInProgress(null);
    }
  };

  const handleOpenReject = (item) => {
    setRejectingItem(item);
    setRejectionReason("");
    setRejectError("");
  };

  const handleCloseReject = () => {
    setRejectingItem(null);
    setRejectionReason("");
    setRejectError("");
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectionReason || rejectionReason.trim().length < 3) {
      setRejectError("A valid rejection reason is mandatory (min 3 characters).");
      return;
    }
    setActionInProgress(rejectingItem.id);
    try {
      await rejectLeaveRequest(rejectingItem.id, rejectionReason.trim());
      toast(`Leave request for ${rejectingItem.name} rejected.`, "warning");
      handleCloseReject();
      await loadLeavesData(true);
    } catch (err) {
      toast(err?.message || "Failed to reject leave request", "error");
    } finally {
      setActionInProgress(null);
    }
  };

  const pendingCount  = leaves.filter((l) => l.status === "Pending").length;
  const approvedCount = leaves.filter((l) => l.status === "Approved").length;
  const rejectedCount = leaves.filter((l) => l.status === "Rejected").length;

  // Filtered by in-memory search and date range
  const filtered = leaves.filter((l) => {
    if (tab !== "All" && l.status !== tab) return false;
    if (deptFilter !== "All" && (l.department || "").toLowerCase() !== deptFilter.toLowerCase()) return false;
    if (startDate && (l.from || l.from_date) < startDate) return false;
    if (endDate && (l.to || l.to_date) > endDate) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      (l.name || "").toLowerCase().includes(q) ||
      (l.employeeId || l.employee_code || "").toLowerCase().includes(q) ||
      (l.department || "").toLowerCase().includes(q) ||
      (l.type || "").toLowerCase().includes(q) ||
      (l.reason || "").toLowerCase().includes(q)
    );
  });

  if (loading && leaves.length === 0) {
    return (
      <div style={{ padding: 60, textAlign: "center", color: C.slate, fontFamily: "Inter, sans-serif" }}>
        <RefreshCw size={28} className="spin" style={{ margin: "0 auto 14px", color: C.teal, display: "block" }} />
        <p style={{ fontWeight: 600, color: C.ink, margin: "0 0 4px" }}>Loading Employee Leave Requests...</p>
        <span style={{ fontSize: 13 }}>Fetching real-time requests from database</span>
      </div>
    );
  }

  return (
    <div className="page-enter">
      <PageHeader
        title="Admin Leave Approval Management"
        subtitle="Review, approve or reject staff time-off requests with real-time database synchronization"
        action={
          <Button
            variant="outline"
            icon={RefreshCw}
            small
            disabled={refreshing}
            onClick={() => loadLeavesData(true)}
          >
            {refreshing ? "Refreshing..." : "Refresh Requests"}
          </Button>
        }
      />

      {/* SUMMARY STAT CARDS */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 20 }}>
        <Card accent={C.amber}>
          <div style={{ fontSize: 12, color: C.slate, fontWeight: 600, marginBottom: 4 }}>Pending Approval</div>
          <div style={{ fontFamily: "Sora, sans-serif", fontSize: 26, fontWeight: 800, color: C.amber }}>
            {pendingCount}
          </div>
          <span style={{ fontSize: 11.5, color: C.slateLight }}>Awaiting admin action</span>
        </Card>

        <Card accent={C.teal}>
          <div style={{ fontSize: 12, color: C.slate, fontWeight: 600, marginBottom: 4 }}>Approved Leaves</div>
          <div style={{ fontFamily: "Sora, sans-serif", fontSize: 26, fontWeight: 800, color: C.teal }}>
            {approvedCount}
          </div>
          <span style={{ fontSize: 11.5, color: C.slateLight }}>Synced with attendance</span>
        </Card>

        <Card accent={C.coral}>
          <div style={{ fontSize: 12, color: C.slate, fontWeight: 600, marginBottom: 4 }}>Rejected Requests</div>
          <div style={{ fontFamily: "Sora, sans-serif", fontSize: 26, fontWeight: 800, color: C.coral }}>
            {rejectedCount}
          </div>
          <span style={{ fontSize: 11.5, color: C.slateLight }}>Reason recorded</span>
        </Card>

        <Card accent={C.ink}>
          <div style={{ fontSize: 12, color: C.slate, fontWeight: 600, marginBottom: 4 }}>Total Requests</div>
          <div style={{ fontFamily: "Sora, sans-serif", fontSize: 26, fontWeight: 800, color: C.ink }}>
            {leaves.length}
          </div>
          <span style={{ fontSize: 11.5, color: C.slateLight }}>All time submissions</span>
        </Card>
      </div>

      {/* FILTER CONTROLS BAR */}
      <Card style={{ padding: "14px 18px", marginBottom: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
          {/* Status Tabs */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[
              { id: "All", label: "All Requests", count: leaves.length },
              { id: "Pending", label: "Pending", count: pendingCount },
              { id: "Approved", label: "Approved", count: approvedCount },
              { id: "Rejected", label: "Rejected", count: rejectedCount },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "6px 14px",
                  borderRadius: 6,
                  border: tab === t.id ? `1px solid ${C.ink}` : `1px solid ${C.border}`,
                  background: tab === t.id ? C.ink : "#fff",
                  color: tab === t.id ? "#fff" : C.slate,
                  fontWeight: 600,
                  fontSize: 12.5,
                  cursor: "pointer",
                  fontFamily: "Inter, sans-serif",
                  transition: "all 0.15s ease",
                }}
              >
                <span>{t.label}</span>
                {t.count > 0 && (
                  <span
                    style={{
                      background: tab === t.id ? "rgba(255,255,255,0.22)" : C.canvas,
                      color: tab === t.id ? "#fff" : C.slate,
                      padding: "1px 6px",
                      borderRadius: 10,
                      fontSize: 11,
                    }}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, border: `1px solid ${C.border}`, borderRadius: 8, padding: "6px 12px", background: C.canvas, minWidth: 240 }}>
            <Search size={14} color={C.slate} />
            <input
              type="text"
              placeholder="Search employee, ID, reason..."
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

        {/* Date Filter & Department row */}
        <div style={{ display: "flex", alignItems: "center", gap: 14, paddingTop: 12, borderTop: `1px solid ${C.border}`, flexWrap: "wrap" }}>
          {/* Department Filter */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.slate }}>Department:</span>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              style={{ padding: "6px 10px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 12.5, color: C.ink, fontFamily: "Inter, sans-serif" }}
            >
              <option value="All">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.name}>{d.name}</option>
              ))}
            </select>
          </div>

          {/* Date Range Filtering */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: C.slate }}>Date From:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              style={{ padding: "5px 8px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 12, color: C.ink }}
            />
            <span style={{ fontSize: 12, color: C.slateLight }}>To:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              style={{ padding: "5px 8px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 12, color: C.ink }}
            />
          </div>

          {(tab !== "All" || deptFilter !== "All" || startDate || endDate || search) && (
            <Button
              variant="ghost"
              small
              onClick={() => {
                setTab("All");
                setDeptFilter("All");
                setStartDate("");
                setEndDate("");
                setSearch("");
              }}
            >
              Clear Filters
            </Button>
          )}
        </div>
      </Card>

      {/* LEAVE REQUESTS TABLE */}
      <Card style={{ padding: 0 }}>
        <Table
          columns={["Employee", "Employee ID", "Department", "Leave Type", "Start Date", "End Date", "Duration", "Reason", "Applied Date", "Status", "Actions"]}
          rows={filtered}
          renderRow={(l) => {
            const appliedDateStr = l.applied_date || l.created_at
              ? new Date(l.applied_date || l.created_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })
              : "--";

            const isPending = l.status === "Pending";
            const isProcessing = actionInProgress === l.id;

            return (
              <tr key={l.id} className="hoverable" style={{ borderBottom: `1px solid ${C.border}` }}>
                {/* Employee Name */}
                <td style={{ padding: "12px 14px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <Avatar name={l.name || "Employee"} size={30} />
                    <span style={{ fontWeight: 600, color: C.ink, fontSize: 13.5 }}>{l.name || "Employee"}</span>
                  </div>
                </td>

                {/* Employee ID */}
                <td style={{ padding: "12px 14px", color: C.slate, fontFamily: "IBM Plex Mono, monospace", fontSize: 12.5 }}>
                  {l.employeeId || l.employee_code || "EMP"}
                </td>

                {/* Department */}
                <td style={{ padding: "12px 14px", color: C.slate, fontSize: 13 }}>
                  {l.department || "General"}
                </td>

                {/* Leave Type */}
                <td style={{ padding: "12px 14px", color: C.ink, fontWeight: 600, fontSize: 13 }}>
                  {l.type || l.leave_type_name || "Leave"}
                </td>

                {/* Start Date */}
                <td style={{ padding: "12px 14px", color: C.slate, fontSize: 13 }}>
                  {l.from || l.from_date}
                </td>

                {/* End Date */}
                <td style={{ padding: "12px 14px", color: C.slate, fontSize: 13 }}>
                  {l.to || l.to_date}
                </td>

                {/* Duration */}
                <td style={{ padding: "12px 14px", color: C.ink, fontWeight: 700, fontSize: 13 }}>
                  {l.days} {l.days === 1 ? "day" : "days"}
                </td>

                {/* Reason */}
                <td style={{ padding: "12px 14px", color: C.slate, fontSize: 12.5, maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={l.reason}>
                  {l.reason || "—"}
                </td>

                {/* Applied Date */}
                <td style={{ padding: "12px 14px", color: C.slateLight, fontSize: 12 }}>
                  {appliedDateStr}
                </td>

                {/* Status */}
                <td style={{ padding: "12px 14px" }}>
                  <Pill tone={statusTone(l.status)}>{l.status}</Pill>
                </td>

                {/* Actions */}
                <td style={{ padding: "12px 14px" }}>
                  {isPending ? (
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => handleApprove(l)}
                        title="Approve leave request"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          padding: "5px 10px",
                          borderRadius: 6,
                          border: "1px solid #bbf7d0",
                          background: "#f0fdf4",
                          color: "#15803d",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                          fontFamily: "Inter, sans-serif",
                        }}
                      >
                        <Check size={13} />
                        <span>{isProcessing ? "..." : "Approve"}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => handleOpenReject(l)}
                        title="Reject leave request with reason"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          padding: "5px 10px",
                          borderRadius: 6,
                          border: "1px solid #fecaca",
                          background: "#fef2f2",
                          color: "#b91c1c",
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: "pointer",
                          fontFamily: "Inter, sans-serif",
                        }}
                      >
                        <XCircle size={13} />
                        <span>Reject</span>
                      </button>
                    </div>
                  ) : l.status === "Rejected" ? (
                    <div style={{ fontSize: 12, color: C.coral }}>
                      <span title={l.rejection_reason || "Rejected by Admin"}>
                        {l.rejection_reason ? `Reason: ${l.rejection_reason}` : "Rejected"}
                      </span>
                    </div>
                  ) : (
                    <span style={{ color: C.teal, fontSize: 12, fontWeight: 600 }}>Processed</span>
                  )}
                </td>
              </tr>
            );
          }}
        />
        {filtered.length === 0 && (
          <EmptyState text="No leave requests found for this filter criteria." />
        )}
      </Card>

      {/* REJECTION REASON MODAL */}
      {rejectingItem && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.45)",
            backdropFilter: "blur(3px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 20,
          }}
        >
          <div
            style={{
              background: "#fff",
              borderRadius: 14,
              maxWidth: 480,
              width: "100%",
              padding: "24px 26px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.15)",
              border: `1px solid ${C.border}`,
              animation: "fadeIn 0.2s ease",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <AlertCircle size={20} color={C.coral} />
                <h3 style={{ fontFamily: "Sora, sans-serif", fontSize: 17, fontWeight: 700, color: C.ink, margin: 0 }}>
                  Reject Leave Request
                </h3>
              </div>
              <button
                type="button"
                onClick={handleCloseReject}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: C.slateLight, padding: 4 }}
              >
                <X size={18} />
              </button>
            </div>

            <p style={{ margin: "0 0 14px", fontSize: 13, color: C.slate, lineHeight: 1.5 }}>
              You are rejecting the <strong>{rejectingItem.type || "leave"}</strong> request for <strong>{rejectingItem.name}</strong> ({rejectingItem.from} to {rejectingItem.to}). You must provide a rejection reason that will be displayed in the employee's portal.
            </p>

            <form onSubmit={handleConfirmReject}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                  Rejection Reason (Required):
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. Inadequate leave balance, critical project release deadline, or staffing shortage..."
                  value={rejectionReason}
                  onChange={(e) => {
                    setRejectionReason(e.target.value);
                    if (rejectError) setRejectError("");
                  }}
                  style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: `1px solid ${rejectError ? C.coral : C.border}`, fontSize: 13, color: C.ink, fontFamily: "Inter, sans-serif" }}
                />
                {rejectError && (
                  <span style={{ fontSize: 11, color: C.coral, marginTop: 4, display: "block" }}>{rejectError}</span>
                )}
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <Button type="button" variant="outline" small onClick={handleCloseReject}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="danger"
                  icon={XCircle}
                  small
                  disabled={actionInProgress === rejectingItem.id}
                >
                  {actionInProgress === rejectingItem.id ? "Processing..." : "Confirm Rejection"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
