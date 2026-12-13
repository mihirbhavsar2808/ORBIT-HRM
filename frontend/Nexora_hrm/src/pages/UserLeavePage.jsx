import React, { useState, useEffect } from "react";
import {
  CalendarDays, Send, Clock, CheckCircle2, XCircle, AlertCircle, RefreshCw, Trash2, ShieldAlert
} from "lucide-react";
import { C } from "../constants/theme";
import { statusTone } from "../utils/helpers";
import { Card, PageHeader, Button, Input, Select, Table, Pill, EmptyState } from "../components/ui";
import { useToast } from "../context/ToastContext";
import { fetchMyLeaves, createLeaveRequest, cancelLeaveRequest } from "../api/leavesApi";
import { getCurrentStoredUser } from "../api/auth";

const LEAVE_TYPES = ["Casual Leave", "Sick Leave", "Paid Leave", "Unpaid Leave"];

export default function UserLeavePage() {
  const toast = useToast();
  const user = getCurrentStoredUser();
  const empName = user?.employee?.name || user?.full_name || "Employee";
  const empCode = user?.employee?.id || "EMP";

  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [tab, setTab] = useState("All");

  const todayStr = new Date().toISOString().split("T")[0];
  const tomorrowStr = new Date(Date.now() + 86400000).toISOString().split("T")[0];

  const [form, setForm] = useState({
    type: "Casual Leave",
    from: todayStr,
    to: tomorrowStr,
    reason: "",
  });
  const [formErrors, setFormErrors] = useState({});

  const setFormField = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (formErrors[k]) {
      setFormErrors((errs) => {
        const next = { ...errs };
        delete next[k];
        return next;
      });
    }
  };

  const calcDays = () => {
    if (!form.from || !form.to) return 1;
    const diff = (new Date(form.to) - new Date(form.from)) / (1000 * 60 * 60 * 24);
    return Math.max(1, Math.round(diff) + 1);
  };
  const totalDays = calcDays();

  const loadMyLeaves = async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    else setRefreshing(true);
    try {
      const res = await fetchMyLeaves();
      const items = Array.isArray(res) ? res : res?.results || [];
      setLeaves(items);
    } catch (err) {
      console.warn("Could not load user leaves:", err);
      toast(err?.message || "Failed to load leave records", "error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadMyLeaves();
  }, []);

  const handleApplyLeave = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!form.from) errors.from = "Start date is required";
    if (!form.to) errors.to = "End date is required";
    if (new Date(form.to) < new Date(form.from)) {
      errors.to = "End date cannot be earlier than start date";
    }
    if (!form.reason || form.reason.trim().length < 3) {
      errors.reason = "Please enter a valid reason for leave (min 3 characters)";
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        type: form.type,
        from: form.from,
        to: form.to,
        from_date: form.from,
        to_date: form.to,
        days: totalDays,
        reason: form.reason.trim(),
      };

      const res = await createLeaveRequest(payload);
      toast("Leave request submitted! It is now pending admin approval.", "success");
      setForm({
        type: "Casual Leave",
        from: todayStr,
        to: tomorrowStr,
        reason: "",
      });
      setFormErrors({});
      await loadMyLeaves(true);
    } catch (err) {
      toast(err?.message || "Failed to submit leave request", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelLeave = async (item) => {
    if (!item || !item.id) return;
    if (!window.confirm("Are you sure you want to cancel this pending leave request?")) {
      return;
    }
    setCancellingId(item.id);
    try {
      await cancelLeaveRequest(item.id);
      toast("Leave request cancelled successfully.", "success");
      await loadMyLeaves(true);
    } catch (err) {
      toast(err?.message || "Failed to cancel leave request", "error");
    } finally {
      setCancellingId(null);
    }
  };

  // Leave Balances
  const defaultQuotas = [
    { type: "Casual Leave", total: 12, color: C.blue },
    { type: "Sick Leave", total: 10, color: C.coral },
    { type: "Paid Leave", total: 15, color: C.teal },
    { type: "Unpaid Leave", total: 10, color: C.amber },
  ];

  const categoryBalances = defaultQuotas.map((b) => {
    const used = leaves
      .filter((l) => l.status === "Approved" && (l.type === b.type || l.leave_type_name === b.type))
      .reduce((s, l) => s + (Number(l.days) || 1), 0);
    return { ...b, used, remaining: Math.max(0, b.total - used) };
  });

  const tabs = ["All", "Pending", "Approved", "Rejected"];
  const filtered = tab === "All" ? leaves : leaves.filter((l) => l.status === tab);

  if (loading && leaves.length === 0) {
    return (
      <div style={{ padding: 60, textAlign: "center", color: C.slate, fontFamily: "Inter, sans-serif" }}>
        <RefreshCw size={28} className="spin" style={{ margin: "0 auto 14px", color: C.teal, display: "block" }} />
        <p style={{ fontWeight: 600, color: C.ink, margin: "0 0 4px" }}>Loading Your Leave Portal...</p>
        <span style={{ fontSize: 13 }}>Fetching real-time requests and quota balances</span>
      </div>
    );
  }

  return (
    <div className="page-enter">
      <PageHeader
        title="Leave Management Portal"
        subtitle={`Apply for time-off, monitor approval status and review balances for ${empName} (${empCode})`}
        action={
          <Button
            variant="outline"
            icon={RefreshCw}
            small
            disabled={refreshing}
            onClick={() => loadMyLeaves(true)}
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </Button>
        }
      />

      {/* LEAVE BALANCE CARDS */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 20 }}>
        {categoryBalances.map((b) => {
          const pct = Math.min(100, Math.round((b.used / b.total) * 100));
          return (
            <Card key={b.type} accent={b.color}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 600, color: C.slate }}>{b.type}</span>
                <CalendarDays size={16} color={b.color} />
              </div>
              <div style={{ fontFamily: "Sora, sans-serif", fontSize: 24, fontWeight: 700, color: C.ink }}>
                {b.remaining} <span style={{ fontSize: 12, fontWeight: 500, color: C.slateLight }}>/ {b.total} days</span>
              </div>
              <div style={{ marginTop: 10, height: 4, borderRadius: 99, background: C.canvas, overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${pct}%`, background: b.color, borderRadius: 99, transition: "width 0.4s ease" }} />
              </div>
              <p style={{ margin: "6px 0 0", fontSize: 11.5, color: C.slateLight }}>
                {b.used} days used this year
              </p>
            </Card>
          );
        })}
      </div>

      {/* APPLY FOR LEAVE CARD */}
      <Card style={{ padding: "22px 24px", marginBottom: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
          <CalendarDays size={18} color={C.teal} />
          <h3 style={{ margin: 0, fontFamily: "Sora, sans-serif", fontSize: 16, fontWeight: 700, color: C.ink }}>
            Apply for Time Off
          </h3>
        </div>

        <form onSubmit={handleApplyLeave}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 16, marginBottom: 16 }}>
            {/* Leave Type */}
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                Leave Type:
              </label>
              <select
                value={form.type}
                onChange={(e) => setFormField("type", e.target.value)}
                style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13, color: C.ink }}
              >
                {LEAVE_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            {/* Start Date */}
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                Start Date:
              </label>
              <input
                type="date"
                value={form.from}
                onChange={(e) => setFormField("from", e.target.value)}
                style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: `1px solid ${formErrors.from ? C.coral : C.border}`, fontSize: 13, color: C.ink }}
              />
              {formErrors.from && (
                <span style={{ fontSize: 11, color: C.coral, marginTop: 4, display: "block" }}>{formErrors.from}</span>
              )}
            </div>

            {/* End Date */}
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                End Date:
              </label>
              <input
                type="date"
                value={form.to}
                onChange={(e) => setFormField("to", e.target.value)}
                style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: `1px solid ${formErrors.to ? C.coral : C.border}`, fontSize: 13, color: C.ink }}
              />
              {formErrors.to && (
                <span style={{ fontSize: 11, color: C.coral, marginTop: 4, display: "block" }}>{formErrors.to}</span>
              )}
            </div>

            {/* Computed Days Badge */}
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                Total Leave Duration:
              </label>
              <div style={{ padding: "8px 14px", borderRadius: 8, background: C.canvas, border: `1px solid ${C.border}`, display: "flex", alignItems: "center", gap: 8 }}>
                <Clock size={16} color={C.teal} />
                <span style={{ fontFamily: "Sora, sans-serif", fontSize: 14, fontWeight: 700, color: C.ink }}>
                  {totalDays} {totalDays === 1 ? "day" : "days"} requested
                </span>
              </div>
            </div>
          </div>

          {/* Reason */}
          <div style={{ marginBottom: 18 }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
              Reason for Leave:
            </label>
            <textarea
              rows={2}
              placeholder="State reason for absence..."
              value={form.reason}
              onChange={(e) => setFormField("reason", e.target.value)}
              style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: `1px solid ${formErrors.reason ? C.coral : C.border}`, fontSize: 13, color: C.ink, fontFamily: "Inter, sans-serif" }}
            />
            {formErrors.reason && (
              <span style={{ fontSize: 11, color: C.coral, marginTop: 4, display: "block" }}>{formErrors.reason}</span>
            )}
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <Button type="submit" variant="teal" icon={Send} disabled={submitting}>
              {submitting ? "Submitting Request..." : "Submit Leave Request"}
            </Button>
          </div>
        </form>
      </Card>

      {/* FILTER TABS */}
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            style={{
              padding: "7px 16px",
              borderRadius: 8,
              cursor: "pointer",
              fontFamily: "Inter, sans-serif",
              fontSize: 13,
              fontWeight: 600,
              background: tab === t ? C.ink : "#fff",
              color: tab === t ? "#fff" : C.slate,
              border: `1px solid ${tab === t ? C.ink : C.border}`,
              transition: "all 0.15s ease",
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {/* LEAVE HISTORY TABLE */}
      <Card style={{ padding: 0 }}>
        <Table
          columns={["Leave Type", "Start Date", "End Date", "Duration", "Applied Date", "Reason", "Status", "Admin Note / Action"]}
          rows={filtered}
          renderRow={(l) => {
            const appliedDateStr = l.applied_date || l.created_at
              ? new Date(l.applied_date || l.created_at).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })
              : "--";

            return (
              <tr key={l.id} className="hoverable" style={{ borderBottom: `1px solid ${C.border}` }}>
                <td style={{ padding: "12px 14px", fontWeight: 600, color: C.ink, fontSize: 13 }}>
                  {l.type || l.leave_type_name || "Leave"}
                </td>
                <td style={{ padding: "12px 14px", color: C.slate, fontSize: 13 }}>
                  {l.from || l.from_date}
                </td>
                <td style={{ padding: "12px 14px", color: C.slate, fontSize: 13 }}>
                  {l.to || l.to_date}
                </td>
                <td style={{ padding: "12px 14px", color: C.ink, fontWeight: 700, fontSize: 13 }}>
                  {l.days} {l.days === 1 ? "day" : "days"}
                </td>
                <td style={{ padding: "12px 14px", color: C.slateLight, fontSize: 12 }}>
                  {appliedDateStr}
                </td>
                <td style={{ padding: "12px 14px", color: C.slate, fontSize: 12.5, maxWidth: 180, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={l.reason}>
                  {l.reason || "—"}
                </td>
                <td style={{ padding: "12px 14px" }}>
                  <Pill tone={statusTone(l.status)}>{l.status}</Pill>
                </td>
                <td style={{ padding: "12px 14px" }}>
                  {l.status === "Pending" ? (
                    <button
                      type="button"
                      disabled={cancellingId === l.id}
                      onClick={() => handleCancelLeave(l)}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 4,
                        padding: "5px 10px",
                        borderRadius: 6,
                        border: "1px solid #fecaca",
                        background: "#fff",
                        color: C.coral,
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: "pointer",
                        fontFamily: "Inter, sans-serif",
                      }}
                    >
                      <Trash2 size={13} />
                      <span>{cancellingId === l.id ? "Cancelling..." : "Cancel Request"}</span>
                    </button>
                  ) : l.status === "Rejected" ? (
                    <div style={{ display: "flex", alignItems: "center", gap: 5, color: C.coral, fontSize: 12 }}>
                      <AlertCircle size={13} />
                      <span title={l.rejection_reason || "No rejection reason provided"}>
                        {l.rejection_reason ? `Rejected: ${l.rejection_reason}` : "Rejected by Admin"}
                      </span>
                    </div>
                  ) : (
                    <span style={{ color: C.teal, fontSize: 12, fontWeight: 600 }}>Approved</span>
                  )}
                </td>
              </tr>
            );
          }}
        />
        {filtered.length === 0 && (
          <EmptyState text="No leave records in this category." />
        )}
      </Card>
    </div>
  );
}
