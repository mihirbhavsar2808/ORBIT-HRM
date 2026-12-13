import React, { useState, useEffect } from "react";
import {
  Mail, Phone, MapPin, Building2, Calendar, ShieldCheck,
  Briefcase, CreditCard, Lock, Eye, EyeOff, Edit3, Save, X,
  KeyRound, CheckCircle2, User, Clock, HeartHandshake, Shield,
  Award, Sparkles, AlertCircle, FileText
} from "lucide-react";
import { C } from "../constants/theme";
import { Card, PageHeader, Avatar, Pill, Button } from "../components/ui";
import { useToast } from "../context/ToastContext";
import { getCurrentStoredUser, changePasswordApi, updateProfileApi, getMeApi } from "../api/auth";

export default function UserProfilePage() {
  const toast = useToast();
  const [user, setUser] = useState(() => getCurrentStoredUser());
  const [activeTab, setActiveTab] = useState("overview");

  // Fetch latest data from server
  useEffect(() => {
    getMeApi()
      .then((res) => {
        if (res) {
          setUser(res);
          localStorage.setItem("orbit_user", JSON.stringify(res));
          localStorage.setItem("nexora_user", JSON.stringify(res));
        }
      })
      .catch((err) => console.warn("Could not sync profile:", err));
  }, []);

  const emp = user?.employee || {};
  const empName = emp.name || user?.full_name || (user?.first_name ? `${user.first_name} ${user.last_name || ""}`.trim() : "Employee");
  const empEmail = user?.email || "employee@orbithrm.com";
  const empCode = emp.id || emp.employee_code || "EMP1001";
  const role = emp.role || "Software Engineer";
  const department = emp.department || "Engineering";
  const manager = emp.manager || "HR / Admin";
  const joinDate = emp.joinDate || "15 Jan 2026";
  const rawSalary = emp.salary || 45000;

  // Contact & Personal Edit state
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [contactForm, setContactForm] = useState(() => {
    try {
      const saved = localStorage.getItem(`orbit_emp_contact_${empCode}`);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      phone: emp.phone || "+91 98765 43210",
      location: emp.location || "Ahmedabad, Gujarat, India",
      emergencyContactName: "Ramesh Bhavsar",
      emergencyContactRelation: "Father",
      emergencyContactPhone: "+91 98250 12345",
      bloodGroup: "B+",
      dob: "1999-08-20",
    };
  });

  // Bank Details State
  const [showSalary, setShowSalary] = useState(false);
  const [showAccountNo, setShowAccountNo] = useState(false);
  const [bankDetails] = useState({
    bankName: "HDFC Bank Ltd.",
    accountNumber: "50100492817291",
    ifscCode: "HDFC0000240",
    branch: "Bodakdev Branch, Ahmedabad",
    panNumber: "ABCDE1234F",
    uanNumber: "101928374650",
  });

  // Password Change State
  const [passForm, setPassForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showOldPass, setShowOldPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [changingPass, setChangingPass] = useState(false);

  const handleSaveContact = (e) => {
    e.preventDefault();
    localStorage.setItem(`orbit_emp_contact_${empCode}`, JSON.stringify(contactForm));
    toast("Personal & contact details updated successfully!", "success");
    setIsEditingContact(false);
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!passForm.oldPassword) {
      toast("Please enter your current password.", "warning");
      return;
    }
    if (passForm.newPassword.length < 8) {
      toast("New password must be at least 8 characters long.", "warning");
      return;
    }
    if (passForm.newPassword !== passForm.confirmPassword) {
      toast("New password and confirm password do not match.", "error");
      return;
    }

    setChangingPass(true);
    try {
      await changePasswordApi(passForm.oldPassword, passForm.newPassword);
      toast("Your portal password was updated successfully!", "success");
      setPassForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast(err?.message || "Failed to update password. Please check your current password.", "error");
    } finally {
      setChangingPass(false);
    }
  };

  const tabs = [
    { key: "overview",   label: "Overview & Work",   icon: Briefcase },
    { key: "personal",   label: "Personal & Contact",icon: User },
    { key: "payroll",    label: "Salary & Bank",     icon: CreditCard },
    { key: "security",   label: "Security & Login",  icon: ShieldCheck },
  ];

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", animation: "fadeIn 0.25s ease" }}>
      <PageHeader
        title="My Employee Profile"
        subtitle="View official personnel records, compensation, and self-service portal settings"
      />

      {/* Hero Profile Card */}
      <div
        style={{
          background: "#ffffff",
          borderRadius: 16,
          border: `1px solid ${C.border}`,
          boxShadow: "0 8px 24px rgba(20, 33, 61, 0.05)",
          overflow: "hidden",
          marginBottom: 24,
        }}
      >
        {/* Top Decorative Gradient Cover */}
        <div
          style={{
            height: 96,
            background: "linear-gradient(135deg, #14213d 0%, #1f8a70 100%)",
            position: "relative",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 14,
              right: 20,
              background: "rgba(255,255,255,0.18)",
              backdropFilter: "blur(4px)",
              padding: "4px 12px",
              borderRadius: 20,
              color: "#ffffff",
              fontSize: 12,
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Sparkles size={13} /> Official Workforce Record
          </div>
        </div>

        {/* Profile Info Row */}
        <div style={{ padding: "0 28px 24px", marginTop: -42, display: "flex", gap: 20, alignItems: "flex-end", flexWrap: "wrap" }}>
          {/* Avatar with Status Ring */}
          <div style={{ position: "relative" }}>
            <div
              style={{
                borderRadius: "50%",
                padding: 4,
                background: "#ffffff",
                boxShadow: "0 4px 14px rgba(0,0,0,0.1)",
              }}
            >
              <Avatar name={empName} size={84} />
            </div>
            <span
              title="Active Employee"
              style={{
                position: "absolute",
                bottom: 6,
                right: 6,
                width: 18,
                height: 18,
                borderRadius: "50%",
                background: "#16a34a",
                border: "3px solid #ffffff",
              }}
            />
          </div>

          {/* Name & Details */}
          <div style={{ flex: 1, minWidth: 240, paddingTop: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <h1 style={{ fontFamily: "Sora, sans-serif", fontSize: 24, fontWeight: 800, color: C.ink, margin: 0 }}>
                {empName}
              </h1>
              <span
                style={{
                  fontFamily: "IBM Plex Mono, monospace",
                  fontSize: 12.5,
                  fontWeight: 700,
                  padding: "3px 9px",
                  borderRadius: 6,
                  background: "#f1f5f9",
                  color: C.ink,
                  border: `1px solid ${C.border}`,
                }}
              >
                {empCode}
              </span>
              <Pill tone="teal">Full-Time Employee</Pill>
            </div>

            <div style={{ fontSize: 14, color: C.slate, marginTop: 4, fontWeight: 500 }}>
              {role} &bull; <strong style={{ color: C.teal }}>{department} Department</strong>
            </div>

            {/* Quick Contact Badges */}
            <div style={{ display: "flex", gap: 16, marginTop: 10, flexWrap: "wrap", fontSize: 13, color: C.slate }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Mail size={14} color={C.teal} /> {empEmail}
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Phone size={14} color={C.teal} /> {contactForm.phone}
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <MapPin size={14} color={C.teal} /> {contactForm.location}
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: "flex", gap: 8, paddingBottom: 4 }}>
            <Button
              variant="outline"
              small
              icon={Edit3}
              onClick={() => {
                setActiveTab("personal");
                setIsEditingContact(true);
              }}
            >
              Edit Contact Info
            </Button>
            <Button
              variant="primary"
              small
              icon={KeyRound}
              onClick={() => setActiveTab("security")}
            >
              Change Password
            </Button>
          </div>
        </div>

        {/* Quick Highlights Bar */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            borderTop: `1px solid ${C.border}`,
            background: "#f8fafc",
          }}
        >
          <div style={{ padding: "14px 20px", borderRight: `1px solid ${C.border}` }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: C.slateLight, textTransform: "uppercase" }}>Joining Date</span>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.ink, marginTop: 2 }}>{joinDate}</div>
          </div>
          <div style={{ padding: "14px 20px", borderRight: `1px solid ${C.border}` }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: C.slateLight, textTransform: "uppercase" }}>Work Shift</span>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.teal, marginTop: 2 }}>General (09:30 AM &ndash; 06:30 PM)</div>
          </div>
          <div style={{ padding: "14px 20px", borderRight: `1px solid ${C.border}` }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: C.slateLight, textTransform: "uppercase" }}>Reporting Manager</span>
            <div style={{ fontSize: 14, fontWeight: 700, color: C.ink, marginTop: 2 }}>{manager}</div>
          </div>
          <div style={{ padding: "14px 20px" }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: C.slateLight, textTransform: "uppercase" }}>Account Security</span>
            <div style={{ fontSize: 14, fontWeight: 700, color: "#16a34a", marginTop: 2 }}>Verified & Active</div>
          </div>
        </div>
      </div>

      {/* Tabs Row */}
      <div style={{ display: "flex", gap: 10, marginBottom: 20, borderBottom: `1px solid ${C.border}`, paddingBottom: 10 }}>
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "9px 18px",
                borderRadius: 8,
                fontSize: 13.5,
                fontWeight: active ? 700 : 500,
                cursor: "pointer",
                background: active ? C.ink : "transparent",
                color: active ? "#ffffff" : C.slate,
                border: "none",
                transition: "all 0.15s ease",
              }}
            >
              <Icon size={16} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW & WORK DETAILS */}
      {activeTab === "overview" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          {/* Employment Details Card */}
          <div style={{ background: "#ffffff", padding: 24, borderRadius: 14, border: `1px solid ${C.border}`, boxShadow: "0 4px 14px rgba(0,0,0,0.03)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18, paddingBottom: 12, borderBottom: `1px solid ${C.border}` }}>
              <Briefcase size={18} color={C.teal} />
              <h3 style={{ fontFamily: "Sora, sans-serif", fontSize: 16, fontWeight: 700, color: C.ink, margin: 0 }}>
                Employment Information
              </h3>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 13.5 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Employee Code:</span>
                <span style={{ fontFamily: "IBM Plex Mono, monospace", fontWeight: 700, color: C.ink }}>{empCode}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Assigned Department:</span>
                <strong style={{ color: C.ink }}>{department}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Job Title / Role:</span>
                <strong style={{ color: C.ink }}>{role}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Direct Reporting Manager:</span>
                <strong style={{ color: C.ink }}>{manager}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Employment Status:</span>
                <Pill tone="teal">Active (Regular)</Pill>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Joining Date:</span>
                <strong style={{ color: C.ink }}>{joinDate}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Work Mode:</span>
                <strong style={{ color: C.teal }}>In-Office (Cyber Heights)</strong>
              </div>
            </div>
          </div>

          {/* Shift & Work Schedule Card */}
          <div style={{ background: "#ffffff", padding: 24, borderRadius: 14, border: `1px solid ${C.border}`, boxShadow: "0 4px 14px rgba(0,0,0,0.03)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 18, paddingBottom: 12, borderBottom: `1px solid ${C.border}` }}>
              <Clock size={18} color={C.blue} />
              <h3 style={{ fontFamily: "Sora, sans-serif", fontSize: 16, fontWeight: 700, color: C.ink, margin: 0 }}>
                Shift & Timing Policies
              </h3>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 13.5 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Allocated Shift:</span>
                <strong style={{ color: C.ink }}>General Day Shift</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Expected Check-In:</span>
                <span style={{ fontFamily: "IBM Plex Mono, monospace", fontWeight: 700, color: C.teal }}>09:30 AM</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Expected Check-Out:</span>
                <span style={{ fontFamily: "IBM Plex Mono, monospace", fontWeight: 700, color: C.teal }}>06:30 PM</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Grace Window:</span>
                <span>15 Minutes (till 09:45 AM)</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Standard Working Hours:</span>
                <span>9h 00m (inc. 1h lunch & break)</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Weekly Working Days:</span>
                <strong>Monday to Friday</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PERSONAL & CONTACT */}
      {activeTab === "personal" && (
        <div style={{ background: "#ffffff", padding: 28, borderRadius: 14, border: `1px solid ${C.border}`, boxShadow: "0 4px 14px rgba(0,0,0,0.03)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, paddingBottom: 14, borderBottom: `1px solid ${C.border}` }}>
            <div>
              <h3 style={{ fontFamily: "Sora, sans-serif", fontSize: 17, fontWeight: 700, color: C.ink, margin: "0 0 4px" }}>
                Personal & Emergency Contact Details
              </h3>
              <p style={{ margin: 0, fontSize: 13, color: C.slate }}>
                Keep your residential address and emergency contact info up-to-date.
              </p>
            </div>
            {!isEditingContact ? (
              <Button variant="outline" small icon={Edit3} onClick={() => setIsEditingContact(true)}>
                Edit Details
              </Button>
            ) : (
              <Button variant="outline" small icon={X} onClick={() => setIsEditingContact(false)}>
                Cancel
              </Button>
            )}
          </div>

          <form onSubmit={handleSaveContact}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 18 }}>
              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                  Full Legal Name
                </label>
                <input
                  type="text"
                  value={empName}
                  disabled
                  style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, background: "#f8fafc", color: C.slate }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                  Registered Work Email
                </label>
                <input
                  type="text"
                  value={empEmail}
                  disabled
                  style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, background: "#f8fafc", color: C.slate }}
                />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 18 }}>
              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                  Primary Phone Number <span style={{ color: C.coral }}>*</span>
                </label>
                <input
                  type="text"
                  disabled={!isEditingContact}
                  value={contactForm.phone}
                  onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                  style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, background: isEditingContact ? "#ffffff" : "#f8fafc", color: C.ink }}
                />
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                  Blood Group
                </label>
                <input
                  type="text"
                  disabled={!isEditingContact}
                  value={contactForm.bloodGroup}
                  onChange={(e) => setContactForm({ ...contactForm, bloodGroup: e.target.value })}
                  style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, background: isEditingContact ? "#ffffff" : "#f8fafc", color: C.ink }}
                />
              </div>
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                Residential Location / Address <span style={{ color: C.coral }}>*</span>
              </label>
              <input
                type="text"
                disabled={!isEditingContact}
                value={contactForm.location}
                onChange={(e) => setContactForm({ ...contactForm, location: e.target.value })}
                style={{ width: "100%", padding: "9px 12px", borderRadius: 8, border: `1px solid ${C.border}`, fontSize: 13.5, background: isEditingContact ? "#ffffff" : "#f8fafc", color: C.ink }}
              />
            </div>

            {/* Emergency Contact Sub-section */}
            <div style={{ background: "#f8fafc", padding: "18px 20px", borderRadius: 10, border: `1px solid ${C.border}`, marginBottom: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <HeartHandshake size={16} color={C.coral} />
                <h4 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: C.ink }}>
                  Emergency Contact Details
                </h4>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.slate, marginBottom: 4 }}>
                    Contact Person Name
                  </label>
                  <input
                    type="text"
                    disabled={!isEditingContact}
                    value={contactForm.emergencyContactName}
                    onChange={(e) => setContactForm({ ...contactForm, emergencyContactName: e.target.value })}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 13, background: isEditingContact ? "#ffffff" : "#f8fafc", color: C.ink }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.slate, marginBottom: 4 }}>
                    Relationship
                  </label>
                  <input
                    type="text"
                    disabled={!isEditingContact}
                    value={contactForm.emergencyContactRelation}
                    onChange={(e) => setContactForm({ ...contactForm, emergencyContactRelation: e.target.value })}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 13, background: isEditingContact ? "#ffffff" : "#f8fafc", color: C.ink }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: C.slate, marginBottom: 4 }}>
                    Emergency Phone
                  </label>
                  <input
                    type="text"
                    disabled={!isEditingContact}
                    value={contactForm.emergencyContactPhone}
                    onChange={(e) => setContactForm({ ...contactForm, emergencyContactPhone: e.target.value })}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 13, background: isEditingContact ? "#ffffff" : "#f8fafc", color: C.ink }}
                  />
                </div>
              </div>
            </div>

            {isEditingContact && (
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <Button type="button" variant="outline" small onClick={() => setIsEditingContact(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="teal" icon={Save} small>
                  Save Contact Information
                </Button>
              </div>
            )}
          </form>
        </div>
      )}

      {/* TAB 3: SALARY & BANK DETAILS */}
      {activeTab === "payroll" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          {/* Compensation Card */}
          <div style={{ background: "#ffffff", padding: 24, borderRadius: 14, border: `1px solid ${C.border}`, boxShadow: "0 4px 14px rgba(0,0,0,0.03)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, paddingBottom: 12, borderBottom: `1px solid ${C.border}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <CreditCard size={18} color={C.teal} />
                <h3 style={{ fontFamily: "Sora, sans-serif", fontSize: 16, fontWeight: 700, color: C.ink, margin: 0 }}>
                  Compensation Structure
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSalary(!showSalary)}
                style={{ background: "none", border: "none", color: C.teal, cursor: "pointer", fontSize: 12.5, fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}
              >
                {showSalary ? <EyeOff size={14} /> : <Eye size={14} />}
                <span>{showSalary ? "Hide" : "Reveal"}</span>
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 13.5 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ color: C.slate }}>Monthly Net Base:</span>
                <strong style={{ fontSize: 16, fontFamily: "IBM Plex Mono, monospace", color: C.teal }}>
                  {showSalary ? `₹${Number(rawSalary).toLocaleString("en-IN")}` : "••••••••"}
                </strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Standard Allowances:</span>
                <span>{showSalary ? "₹5,000 / mo" : "••••"}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>PF & Tax Deductions:</span>
                <span>{showSalary ? "₹2,400 / mo" : "••••"}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Pay Cycle:</span>
                <strong>Monthly (End of Month)</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Salary Slip Access:</span>
                <span style={{ color: C.teal, fontWeight: 600 }}>Available in Employee Portal</span>
              </div>
            </div>
          </div>

          {/* Bank Account Info Card */}
          <div style={{ background: "#ffffff", padding: 24, borderRadius: 14, border: `1px solid ${C.border}`, boxShadow: "0 4px 14px rgba(0,0,0,0.03)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, paddingBottom: 12, borderBottom: `1px solid ${C.border}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <Building2 size={18} color={C.blue} />
                <h3 style={{ fontFamily: "Sora, sans-serif", fontSize: 16, fontWeight: 700, color: C.ink, margin: 0 }}>
                  Bank & Tax Registration
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAccountNo(!showAccountNo)}
                style={{ background: "none", border: "none", color: C.blue, cursor: "pointer", fontSize: 12.5, fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}
              >
                {showAccountNo ? <EyeOff size={14} /> : <Eye size={14} />}
                <span>{showAccountNo ? "Mask" : "Show"}</span>
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 13.5 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Bank Name:</span>
                <strong>{bankDetails.bankName}</strong>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Account Number:</span>
                <span style={{ fontFamily: "IBM Plex Mono, monospace", fontWeight: 700, color: C.ink }}>
                  {showAccountNo ? bankDetails.accountNumber : "••••••••" + bankDetails.accountNumber.slice(-4)}
                </span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>IFSC Code:</span>
                <span style={{ fontFamily: "IBM Plex Mono, monospace", fontWeight: 600 }}>{bankDetails.ifscCode}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>Bank Branch:</span>
                <span>{bankDetails.branch}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>PAN Number:</span>
                <span style={{ fontFamily: "IBM Plex Mono, monospace", fontWeight: 600 }}>{bankDetails.panNumber}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: C.slate }}>UAN / PF Number:</span>
                <span style={{ fontFamily: "IBM Plex Mono, monospace" }}>{bankDetails.uanNumber}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: SECURITY & PASSWORD */}
      {activeTab === "security" && (
        <div style={{ background: "#ffffff", padding: 28, borderRadius: 14, border: `1px solid ${C.border}`, boxShadow: "0 4px 14px rgba(0,0,0,0.03)" }}>
          <div style={{ marginBottom: 20, paddingBottom: 14, borderBottom: `1px solid ${C.border}` }}>
            <h3 style={{ fontFamily: "Sora, sans-serif", fontSize: 17, fontWeight: 700, color: C.ink, margin: "0 0 4px" }}>
              Change Portal Password & Security Credentials
            </h3>
            <p style={{ margin: 0, fontSize: 13, color: C.slate }}>
              Keep your account secure with a strong password. You will need your existing password to update.
            </p>
          </div>

          <form onSubmit={handleChangePassword} style={{ maxWidth: 480 }}>
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: C.slate, marginBottom: 6 }}>
                Current Password <span style={{ color: C.coral }}>*</span>
              </label>
              <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
                <input
                  type={showOldPass ? "text" : "password"}
                  placeholder="Enter your current password"
                  value={passForm.oldPassword}
                  onChange={(e) => setPassForm({ ...passForm, oldPassword: e.target.value })}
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
                  placeholder="Create a new password"
                  value={passForm.newPassword}
                  onChange={(e) => setPassForm({ ...passForm, newPassword: e.target.value })}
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
                  placeholder="Re-type new password"
                  value={passForm.confirmPassword}
                  onChange={(e) => setPassForm({ ...passForm, confirmPassword: e.target.value })}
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

            <Button type="submit" variant="teal" icon={KeyRound} disabled={changingPass}>
              {changingPass ? "Updating Password..." : "Update Password"}
            </Button>
          </form>

          {/* Security details row */}
          <div style={{ marginTop: 28, paddingTop: 18, borderTop: `1px solid ${C.border}`, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div style={{ background: "#f8fafc", padding: "14px 16px", borderRadius: 10, border: `1px solid ${C.border}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: C.teal, fontWeight: 700, fontSize: 13, marginBottom: 4 }}>
                <ShieldCheck size={16} /> Two-Factor Authentication
              </div>
              <p style={{ margin: 0, fontSize: 12, color: C.slate }}>
                Enforced by company policy via registered email address ({empEmail}).
              </p>
            </div>
            <div style={{ background: "#f8fafc", padding: "14px 16px", borderRadius: 10, border: `1px solid ${C.border}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: C.blue, fontWeight: 700, fontSize: 13, marginBottom: 4 }}>
                <Lock size={16} /> Active Session Security
              </div>
              <p style={{ margin: 0, fontSize: 12, color: C.slate }}>
                Sessions automatically expire after 8 hours of inactivity.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
