import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Building2, Clock, Shield, Bell, Users, CreditCard,
  Save, CheckCircle2, Lock, Eye, EyeOff, Sparkles, AlertCircle,
  Mail, Phone, MapPin, Globe, Calendar, RefreshCw, KeyRound,
  Sliders, Check, ChevronRight
} from "lucide-react";
import { C } from "../constants/theme";
import { Card, PageHeader, Button, Avatar, Pill } from "../components/ui";
import { useToast } from "../context/ToastContext";
import { useSubscription } from "../context/SubscriptionContext";
import { getCurrentStoredUser, changePasswordApi } from "../api/auth";

export default function SettingsPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const { activePlanName, tier, allowedPages } = useSubscription();
  const user = getCurrentStoredUser();

  const [activeTab, setActiveTab] = useState("company");

  // Company Information State (persisted locally)
  const [companyForm, setCompanyForm] = useState(() => {
    try {
      const saved = localStorage.getItem("orbit_company_settings");
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      companyName: "ORbit HRM Technologies Pvt. Ltd.",
      legalName: "ORbit HRM Solutions India Ltd.",
      supportEmail: "support@orbithrm.com",
      hrEmail: "hr@orbithrm.com",
      phone: "+91 (079) 4890-2100",
      website: "https://orbithrm.io",
      address: "Tower B, Cyber Heights, SG Highway, Ahmedabad, Gujarat 380054",
      currency: "INR (₹)",
      timezone: "Asia/Kolkata (IST +5:30)",
      workWeek: "Mon – Fri",
      fiscalYearStart: "April",
    };
  });

  // Work Shift & Policy State
  const [scheduleForm, setScheduleForm] = useState(() => {
    try {
      const saved = localStorage.getItem("orbit_schedule_settings");
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      defaultCheckIn: "09:30 AM",
      defaultCheckOut: "06:30 PM",
      graceMinutes: "15",
      fullDayHours: "8.5",
      halfDayHours: "4.5",
      overtimeAllowed: true,
      autoAbsentIfNoPunch: true,
    };
  });

  // Security Form State
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // Notification Toggles State
  const [notifPreferences, setNotifPreferences] = useState(() => {
    try {
      const saved = localStorage.getItem("orbit_notif_prefs");
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      leaveRequests: true,
      payrollAlerts: true,
      lateCheckinAlerts: true,
      candidateApplications: true,
      performanceCycles: true,
      securityLogins: true,
    };
  });

  const handleSaveCompany = (e) => {
    e.preventDefault();
    localStorage.setItem("orbit_company_settings", JSON.stringify(companyForm));
    toast("Company profile preferences saved successfully!", "success");
  };

  const handleSaveSchedule = (e) => {
    e.preventDefault();
    localStorage.setItem("orbit_schedule_settings", JSON.stringify(scheduleForm));
    toast("Attendance & shift policy settings saved successfully!", "success");
  };

  const handleSaveNotifs = (e) => {
    e.preventDefault();
    localStorage.setItem("orbit_notif_prefs", JSON.stringify(notifPreferences));
    toast("Notification preferences updated!", "success");
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!passwordForm.oldPassword) {
      toast("Please enter your current password.", "warning");
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      toast("New password must be at least 8 characters long.", "warning");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast("New password and confirm password do not match.", "error");
      return;
    }

    setUpdatingPassword(true);
    try {
      await changePasswordApi(passwordForm.oldPassword, passwordForm.newPassword);
      toast("Password updated successfully! Keep your credentials safe.", "success");
      setPasswordForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast(err?.message || "Failed to change password. Check your current password.", "error");
    } finally {
      setUpdatingPassword(false);
    }
  };

  const tabs = [
    { key: "company",      label: "Company Profile",     icon: Building2, desc: "Organization identity, contact & location" },
    { key: "schedule",     label: "Work Shift Policies", icon: Clock,     desc: "Default hours, grace time & shift rules" },
    { key: "security",     label: "Security & Login",    icon: Shield,    desc: "Admin credentials, password & 2FA" },
    { key: "notifications",label: "Alerts & Notifications", icon: Bell,  desc: "Email & dashboard notification triggers" },
    { key: "team",         label: "Admins & Roles",      icon: Users,     desc: "System administrators and privilege levels" },
    { key: "subscription", label: "Plan & Modules",      icon: CreditCard,desc: "Active tier, features & billing" },
  ];

  return (
    <div style={{ maxWidth: 1140, margin: "0 auto", animation: "fadeIn 0.25s ease" }}>
      <PageHeader
        title="Admin Settings & System Preferences"
        subtitle="Manage global organizational parameters, work policies, and administrative security"
        action={
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "6px 14px",
                borderRadius: 8,
                background: "#ffffff",
                border: `1px solid ${C.border}`,
                fontSize: 12.5,
                fontWeight: 600,
                color: C.ink,
                boxShadow: "0 2px 6px rgba(0,0,0,0.03)",
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  background:
                    tier === "enterprise"
                      ? "#a855f7"
                      : tier === "professional"
                      ? "#3b82f6"
                      : tier === "starter"
                      ? "#10b981"
                      : "#94a3b8",
                }}
              />
              Active: <strong>{activePlanName}</strong>
            </span>
            <Button
              variant="outline"
              small
              icon={CreditCard}
              onClick={() => navigate("/subscription")}
            >
              Manage Plan
            </Button>
          </div>
        }
      />

      {/* Main Grid: Sidebar Tabs + Active Panel */}
      <div style={{ display: "grid", gridTemplateColumns: "270px 1fr", gap: 24, alignItems: "start" }}>

        {/* Navigation Tabs Pill Sidebar */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.key;
            return (
              <div
                key={t.key}
                onClick={() => setActiveTab(t.key)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "12px 14px",
                  borderRadius: 10,
                  cursor: "pointer",
                  background: active ? "#ffffff" : "transparent",
                  border: `1px solid ${active ? C.border : "transparent"}`,
                  boxShadow: active ? "0 4px 14px rgba(20, 33, 61, 0.05)" : "none",
                  borderLeft: active ? `4px solid ${C.teal}` : "4px solid transparent",
                  transition: "all 0.16s ease",
                }}
              >
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 8,
                    background: active ? C.tealSoft : "#f1f5f9",
                    color: active ? C.teal : C.slate,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <Icon size={17} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontFamily: "Inter, sans-serif",
                      fontWeight: active ? 700 : 600,
                      fontSize: 13.5,
                      color: active ? C.ink : C.slate,
                    }}
                  >
                    {t.label}
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: C.slateLight,
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      marginTop: 2,
                    }}
                  >
                    {t.desc}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Content Card Panel */}
        <div style={{ background: "#ffffff", border: `1px solid ${C.border}`, borderRadius: 14, padding: "28px 32px", boxShadow: "0 6px 20px rgba(20, 33, 61, 0.04)" }}>

          {/* TAB 1: COMPANY PROFILE */}
          {activeTab === "company" && (
            <form onSubmit={handleSaveCompany}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, paddingBottom: 16, borderBottom: `1px solid ${C.border}` }}>
                <div>
                  <h3 style={{ fontFamily: "Sora, sans-serif", fontSize: 18, fontWeight: 700, color: C.ink, margin: "0 0 4px" }}>
                    Organization Profile
                  </h3>
                  <p style={{ margin: 0, fontSize: 13, color: C.slate }}>
                    General company identity, contact channels, and regional settings.
                  </p>
                </div>
                <Button type="submit" variant="teal" icon={Save} small>
                  Save Changes
                </Button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                    Company Trade Name <span style={{ color: C.coral }}>*</span>
                  </label>
                  <input
                    type="text"
                    value={companyForm.companyName}
                    onChange={(e) => setCompanyForm({ ...companyForm, companyName: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, color: C.ink }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                    Legal Registered Entity
                  </label>
                  <input
                    type="text"
                    value={companyForm.legalName}
                    onChange={(e) => setCompanyForm({ ...companyForm, legalName: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, color: C.ink }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                    Official Support Email
                  </label>
                  <input
                    type="email"
                    value={companyForm.supportEmail}
                    onChange={(e) => setCompanyForm({ ...companyForm, supportEmail: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, color: C.ink }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                    HR & Grievance Email
                  </label>
                  <input
                    type="email"
                    value={companyForm.hrEmail}
                    onChange={(e) => setCompanyForm({ ...companyForm, hrEmail: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, color: C.ink }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                    Headquarters Phone
                  </label>
                  <input
                    type="text"
                    value={companyForm.phone}
                    onChange={(e) => setCompanyForm({ ...companyForm, phone: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, color: C.ink }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                    Corporate Website
                  </label>
                  <input
                    type="text"
                    value={companyForm.website}
                    onChange={(e) => setCompanyForm({ ...companyForm, website: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, color: C.ink }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: 18 }}>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                  Office Physical Address
                </label>
                <textarea
                  rows={2}
                  value={companyForm.address}
                  onChange={(e) => setCompanyForm({ ...companyForm, address: e.target.value })}
                  style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, color: C.ink, fontFamily: "Inter, sans-serif" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                    Default Currency
                  </label>
                  <select
                    value={companyForm.currency}
                    onChange={(e) => setCompanyForm({ ...companyForm, currency: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13, color: C.ink, background: "#f8fafc" }}
                  >
                    <option value="INR (₹)">INR (₹) - Indian Rupee</option>
                    <option value="USD ($)">USD ($) - US Dollar</option>
                    <option value="EUR (€)">EUR (€) - Euro</option>
                    <option value="GBP (£)">GBP (£) - British Pound</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                    System Time Zone
                  </label>
                  <select
                    value={companyForm.timezone}
                    onChange={(e) => setCompanyForm({ ...companyForm, timezone: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13, color: C.ink, background: "#f8fafc" }}
                  >
                    <option value="Asia/Kolkata (IST +5:30)">Asia/Kolkata (IST +5:30)</option>
                    <option value="UTC (GMT +0:00)">UTC (GMT +0:00)</option>
                    <option value="America/New_York (EST -5:00)">America/New_York (EST -5:00)</option>
                    <option value="America/Los_Angeles (PST -8:00)">America/Los_Angeles (PST -8:00)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                    Standard Work Week
                  </label>
                  <select
                    value={companyForm.workWeek}
                    onChange={(e) => setCompanyForm({ ...companyForm, workWeek: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13, color: C.ink, background: "#f8fafc" }}
                  >
                    <option value="Mon – Fri">Monday – Friday (5 Days)</option>
                    <option value="Mon – Sat">Monday – Saturday (6 Days)</option>
                  </select>
                </div>
              </div>
            </form>
          )}

          {/* TAB 2: WORK SHIFT POLICIES */}
          {activeTab === "schedule" && (
            <form onSubmit={handleSaveSchedule}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, paddingBottom: 16, borderBottom: `1px solid ${C.border}` }}>
                <div>
                  <h3 style={{ fontFamily: "Sora, sans-serif", fontSize: 18, fontWeight: 700, color: C.ink, margin: "0 0 4px" }}>
                    Attendance & Shift Policies
                  </h3>
                  <p style={{ margin: 0, fontSize: 13, color: C.slate }}>
                    Configure standard daily working hours, arrival grace window, and calculation parameters.
                  </p>
                </div>
                <Button type="submit" variant="teal" icon={Save} small>
                  Save Shift Rules
                </Button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 18 }}>
                <div style={{ background: "#f8fafc", padding: "14px 16px", borderRadius: 10, border: `1px solid ${C.border}` }}>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 700, color: C.ink, marginBottom: 6 }}>
                    Standard Shift Start (Check-In)
                  </label>
                  <input
                    type="text"
                    value={scheduleForm.defaultCheckIn}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, defaultCheckIn: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 14, fontFamily: "IBM Plex Mono, monospace", fontWeight: 600, color: C.ink, background: "#fff" }}
                  />
                  <span style={{ fontSize: 11, color: C.slateLight, marginTop: 4, display: "block" }}>
                    Arrivals after this time + grace window are marked <strong>Late</strong>.
                  </span>
                </div>

                <div style={{ background: "#f8fafc", padding: "14px 16px", borderRadius: 10, border: `1px solid ${C.border}` }}>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 700, color: C.ink, marginBottom: 6 }}>
                    Standard Shift End (Check-Out)
                  </label>
                  <input
                    type="text"
                    value={scheduleForm.defaultCheckOut}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, defaultCheckOut: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 14, fontFamily: "IBM Plex Mono, monospace", fontWeight: 600, color: C.ink, background: "#fff" }}
                  />
                  <span style={{ fontSize: 11, color: C.slateLight, marginTop: 4, display: "block" }}>
                    Standard closing time for payroll calculation.
                  </span>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 16, marginBottom: 22 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                    Grace Period (Minutes)
                  </label>
                  <input
                    type="number"
                    value={scheduleForm.graceMinutes}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, graceMinutes: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, color: C.ink }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                    Full-Day Min. Hours
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={scheduleForm.fullDayHours}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, fullDayHours: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, color: C.ink }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                    Half-Day Min. Hours
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={scheduleForm.halfDayHours}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, halfDayHours: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, color: C.ink }}
                  />
                </div>
              </div>

              <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 16, display: "flex", flexDirection: "column", gap: 12 }}>
                <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", padding: "8px 0" }}>
                  <div>
                    <strong style={{ fontSize: 13.5, color: C.ink }}>Enable Overtime Tracking</strong>
                    <p style={{ margin: "2px 0 0", fontSize: 12, color: C.slate }}>Automatically calculate extra working hours beyond standard shift</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={scheduleForm.overtimeAllowed}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, overtimeAllowed: e.target.checked })}
                    style={{ width: 18, height: 18, accentColor: C.teal, cursor: "pointer" }}
                  />
                </label>
                <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", padding: "8px 0" }}>
                  <div>
                    <strong style={{ fontSize: 13.5, color: C.ink }}>Auto-Mark Absent for Zero Log</strong>
                    <p style={{ margin: "2px 0 0", fontSize: 12, color: C.slate }}>If no check-in is logged by 12:00 PM, mark status as Absent automatically</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={scheduleForm.autoAbsentIfNoPunch}
                    onChange={(e) => setScheduleForm({ ...scheduleForm, autoAbsentIfNoPunch: e.target.checked })}
                    style={{ width: 18, height: 18, accentColor: C.teal, cursor: "pointer" }}
                  />
                </label>
              </div>
            </form>
          )}

          {/* TAB 3: SECURITY & PASSWORD */}
          {activeTab === "security" && (
            <div>
              <div style={{ marginBottom: 20, paddingBottom: 16, borderBottom: `1px solid ${C.border}` }}>
                <h3 style={{ fontFamily: "Sora, sans-serif", fontSize: 18, fontWeight: 700, color: C.ink, margin: "0 0 4px" }}>
                  Admin Security & Authentication
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: C.slate }}>
                  Update your administrator account password and authentication settings.
                </p>
              </div>

              {/* Password Change Form */}
              <form onSubmit={handleChangePassword} style={{ maxWidth: 500 }}>
                <div style={{ marginBottom: 14 }}>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                    Current Admin Password <span style={{ color: C.coral }}>*</span>
                  </label>
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <input
                      type={showOldPass ? "text" : "password"}
                      placeholder="Enter your existing password"
                      value={passwordForm.oldPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
                      style={{ width: "100%", padding: "9px 12px", paddingRight: 40, borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, color: C.ink }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowOldPass(!showOldPass)}
                      style={{ position: "absolute", right: 10, background: "none", border: "none", color: C.slateLight, cursor: "pointer" }}
                    >
                      {showOldPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div style={{ marginBottom: 14 }}>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                    New Password <span style={{ color: C.coral }}>*</span> (Min. 8 characters)
                  </label>
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <input
                      type={showNewPass ? "text" : "password"}
                      placeholder="Enter a strong new password"
                      value={passwordForm.newPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                      style={{ width: "100%", padding: "9px 12px", paddingRight: 40, borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, color: C.ink }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass(!showNewPass)}
                      style={{ position: "absolute", right: 10, background: "none", border: "none", color: C.slateLight, cursor: "pointer" }}
                    >
                      {showNewPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                    Confirm New Password <span style={{ color: C.coral }}>*</span>
                  </label>
                  <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                    <input
                      type={showConfirmPass ? "text" : "password"}
                      placeholder="Re-enter your new password"
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                      style={{ width: "100%", padding: "9px 12px", paddingRight: 40, borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, color: C.ink }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                      style={{ position: "absolute", right: 10, background: "none", border: "none", color: C.slateLight, cursor: "pointer" }}
                    >
                      {showConfirmPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <Button type="submit" variant="teal" icon={KeyRound} disabled={updatingPassword}>
                  {updatingPassword ? "Verifying & Updating..." : "Update Password in Database"}
                </Button>
              </form>

              {/* Security info cards */}
              <div style={{ marginTop: 28, paddingTop: 20, borderTop: `1px solid ${C.border}`, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <div style={{ background: "#f8fafc", padding: "14px 16px", borderRadius: 10, border: `1px solid ${C.border}` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, color: C.teal, fontWeight: 700, fontSize: 13, marginBottom: 4 }}>
                    <Shield size={16} /> Two-Factor Authentication
                  </div>
                  <p style={{ margin: 0, fontSize: 12, color: C.slate }}>
                    Email verification code on unrecognized login attempts is active by default.
                  </p>
                </div>
                <div style={{ background: "#f8fafc", padding: "14px 16px", borderRadius: 10, border: `1px solid ${C.border}` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, color: C.blue, fontWeight: 700, fontSize: 13, marginBottom: 4 }}>
                    <Clock size={16} /> JWT Session Lifetime
                  </div>
                  <p style={{ margin: 0, fontSize: 12, color: C.slate }}>
                    8-Hour active token rotation with auto-blacklisting on sign out.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: NOTIFICATIONS & ALERTS */}
          {activeTab === "notifications" && (
            <form onSubmit={handleSaveNotifs}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, paddingBottom: 16, borderBottom: `1px solid ${C.border}` }}>
                <div>
                  <h3 style={{ fontFamily: "Sora, sans-serif", fontSize: 18, fontWeight: 700, color: C.ink, margin: "0 0 4px" }}>
                    Automated Alert Preferences
                  </h3>
                  <p style={{ margin: 0, fontSize: 13, color: C.slate }}>
                    Choose which activities trigger immediate email and dashboard notifications.
                  </p>
                </div>
                <Button type="submit" variant="teal" icon={Save} small>
                  Save Preferences
                </Button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {[
                  { key: "leaveRequests", title: "New Leave Requests", desc: "Notify HR whenever an employee submits a new leave request" },
                  { key: "payrollAlerts", title: "Payroll Run & Salary Processing", desc: "Reminders 3 days before month-end for pending payroll calculations" },
                  { key: "lateCheckinAlerts", title: "Daily Attendance Anomalies", desc: "Daily summary of late check-ins and unpunched records" },
                  { key: "candidateApplications", title: "Job Applications & Recruitment", desc: "Notify when a new applicant applies for an open position" },
                  { key: "performanceCycles", title: "Performance Review Cycles", desc: "Quarterly reminders for scheduled employee performance appraisals" },
                  { key: "securityLogins", title: "Security & Login Warnings", desc: "Instant alert on failed login attempts or credential resets" },
                ].map((item) => (
                  <label
                    key={item.key}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "12px 16px",
                      borderRadius: 10,
                      background: notifPreferences[item.key] ? "#f0fdf4" : "#f8fafc",
                      border: `1px solid ${notifPreferences[item.key] ? "#bbf7d0" : C.border}`,
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: 13.5, color: notifPreferences[item.key] ? "#14532d" : C.ink }}>
                        {item.title}
                      </strong>
                      <p style={{ margin: "2px 0 0", fontSize: 12, color: notifPreferences[item.key] ? "#166534" : C.slate }}>
                        {item.desc}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={notifPreferences[item.key]}
                      onChange={(e) => setNotifPreferences({ ...notifPreferences, [item.key]: e.target.checked })}
                      style={{ width: 19, height: 19, accentColor: C.teal, cursor: "pointer" }}
                    />
                  </label>
                ))}
              </div>
            </form>
          )}

          {/* TAB 5: ADMINS & ROLES */}
          {activeTab === "team" && (
            <div>
              <div style={{ marginBottom: 20, paddingBottom: 16, borderBottom: `1px solid ${C.border}` }}>
                <h3 style={{ fontFamily: "Sora, sans-serif", fontSize: 18, fontWeight: 700, color: C.ink, margin: "0 0 4px" }}>
                  Administrators & System Roles
                </h3>
                <p style={{ margin: 0, fontSize: 13, color: C.slate }}>
                  Active administrator accounts with privileged portal access.
                </p>
              </div>

              {/* Admin Accounts List */}
              <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
                {[
                  { name: "Nexora Administrator", email: "admin@nexorahrm.com", role: "Super Administrator", active: true },
                  { name: "ORbit HR Manager", email: "admin@orbithrm.com", role: "HR Administrator", active: true },
                ].map((adm, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "14px 18px",
                      borderRadius: 10,
                      border: `1px solid ${C.border}`,
                      background: "#f8fafc",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <Avatar name={adm.name} size={40} />
                      <div>
                        <strong style={{ fontSize: 14, color: C.ink }}>{adm.name}</strong>
                        <div style={{ fontSize: 12, color: C.slate }}>{adm.email}</div>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <Pill tone="teal">{adm.role}</Pill>
                      <span style={{ fontSize: 12, color: "#16a34a", fontWeight: 700 }}>● Active</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Role Permissions Matrix Summary */}
              <div style={{ background: "#f8fafc", padding: "16px 20px", borderRadius: 10, border: `1px solid ${C.border}` }}>
                <h4 style={{ margin: "0 0 10px", fontSize: 13.5, fontWeight: 700, color: C.ink }}>
                  Security Privileges Architecture
                </h4>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, fontSize: 12, color: C.slate }}>
                  <div>🛡️ <strong>Super Admin:</strong> Full DB read/write, plan management, policies</div>
                  <div>👥 <strong>HR Manager:</strong> Employee onboarding, attendance & leave approval</div>
                  <div>💼 <strong>Payroll Officer:</strong> Salary structures, pay slips & allowances</div>
                  <div>👤 <strong>Employee:</strong> Self-service dashboard, attendance punch & leave apply</div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 6: SUBSCRIPTION & PLAN SUMMARY */}
          {activeTab === "subscription" && (
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20, paddingBottom: 16, borderBottom: `1px solid ${C.border}` }}>
                <div>
                  <h3 style={{ fontFamily: "Sora, sans-serif", fontSize: 18, fontWeight: 700, color: C.ink, margin: "0 0 4px" }}>
                    Subscription Plan & Accessible Modules
                  </h3>
                  <p style={{ margin: 0, fontSize: 13, color: C.slate }}>
                    Review your currently unlocked modules and upgrade options.
                  </p>
                </div>
                <Button variant="teal" icon={CreditCard} small onClick={() => navigate("/subscription")}>
                  Change Plan
                </Button>
              </div>

              <div
                style={{
                  background: "linear-gradient(135deg, #14213d 0%, #1e2e52 100%)",
                  borderRadius: 12,
                  padding: "24px 28px",
                  color: "#ffffff",
                  marginBottom: 20,
                  boxShadow: "0 8px 24px rgba(20, 33, 61, 0.15)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <span style={{ textTransform: "uppercase", fontSize: 11, letterSpacing: "1px", fontWeight: 700, color: C.tealSoft }}>
                    Current Active Tier
                  </span>
                  <span style={{ background: "rgba(31,138,112,0.3)", color: "#a7f3d0", padding: "3px 10px", borderRadius: 999, fontSize: 11, fontWeight: 700 }}>
                    Active & Verified
                  </span>
                </div>
                <h2 style={{ fontFamily: "Sora, sans-serif", fontSize: 26, fontWeight: 800, margin: "0 0 6px" }}>
                  {activePlanName}
                </h2>
                <p style={{ margin: "0 0 16px", fontSize: 13.5, color: "rgba(255,255,255,0.75)" }}>
                  Your Admin sidebar automatically displays the pages included in this tier.
                </p>
                <div style={{ display: "flex", gap: 10 }}>
                  <Button variant="teal" small onClick={() => navigate("/subscription")}>
                    Upgrade or Switch Plan
                  </Button>
                </div>
              </div>

              {/* Module access breakdown */}
              <h4 style={{ fontSize: 14, fontWeight: 700, color: C.ink, marginBottom: 10 }}>
                Feature Access on {activePlanName}:
              </h4>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {[
                  { name: "Dashboard Overview", key: "dashboard" },
                  { name: "Subscription Management", key: "subscription" },
                  { name: "Employees Directory", key: "employees" },
                  { name: "Daily Attendance & Punches", key: "attendance" },
                  { name: "Leave Approvals & Tracking", key: "leave" },
                  { name: "General Settings", key: "settings" },
                  { name: "Payroll Management", key: "payroll" },
                  { name: "Department Structure", key: "departments" },
                  { name: "Recruitment & Jobs", key: "recruitment" },
                  { name: "Performance Reviews", key: "performance" },
                ].map((mod) => {
                  const unlocked = allowedPages?.includes(mod.key);
                  return (
                    <div
                      key={mod.key}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        padding: "10px 14px",
                        borderRadius: 8,
                        background: unlocked ? "#f0fdf4" : "#f8fafc",
                        border: `1px solid ${unlocked ? "#bbf7d0" : C.border}`,
                        fontSize: 13,
                        color: unlocked ? "#14532d" : C.slateLight,
                      }}
                    >
                      {unlocked ? (
                        <CheckCircle2 size={16} color="#16a34a" />
                      ) : (
                        <Lock size={15} color="#94a3b8" />
                      )}
                      <span style={{ fontWeight: unlocked ? 600 : 400 }}>{mod.name}</span>
                      <span style={{ marginLeft: "auto", fontSize: 11, fontWeight: 700, color: unlocked ? "#16a34a" : "#94a3b8" }}>
                        {unlocked ? "ACTIVE" : "LOCKED"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
