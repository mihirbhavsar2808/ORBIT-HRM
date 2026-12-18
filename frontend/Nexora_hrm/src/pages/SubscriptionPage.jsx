import React, { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Check, Sparkles, ShieldCheck, Lock, AlertTriangle, ArrowUpRight } from "lucide-react";
import "./SubscriptionPage.css";
import { getPlans, subscribeToPlan, getMySubscription } from "../api/subscriptionApi";
import { useSubscription, TIER_RANK, getTierFromPlanName } from "../context/SubscriptionContext";

// Detailed module lists corresponding to the 4 plans
const PLAN_FEATURE_MAP = {
  free: {
    included: [
      "Dashboard Overview",
      "Subscription Management",
      "Employees Directory & Profiles",
      "Daily Attendance Tracking",
      "Leave Approvals & Requests",
      "General System Settings",
    ],
    locked: [
      "Payroll Management",
      "Department Management",
      "Recruitment & Candidates",
      "Performance Reviews",
    ],
  },
  starter: {
    included: [
      "All Free Plan Features",
      "Payroll Management & Salary Slips",
      "Attendance & Leave Approvals",
      "Employees Management",
      "Dashboard & System Settings",
    ],
    locked: [
      "Department Management",
      "Recruitment & Candidates",
      "Performance Reviews",
    ],
  },
  professional: {
    included: [
      "All Starter Plan Features",
      "Department Management & Structure",
      "Full Payroll Management",
      "Attendance & Leave Approvals",
      "Employees Management",
      "Dashboard & System Settings",
    ],
    locked: [
      "Recruitment & Candidates",
      "Performance Reviews",
    ],
  },
  enterprise: {
    included: [
      "All Professional Plan Features",
      "Recruitment & Applicant Pipeline",
      "Performance Reviews & Goals",
      "Department Management",
      "Full Payroll & Salary Slips",
      "Employees & Attendance Tracking",
      "Leave Approvals & Management",
      "Priority Access & All Settings",
    ],
    locked: [],
  },
};

const SubscriptionPage = () => {
  const location = useLocation();
  const {
    subscription: globalSub,
    refreshSubscription,
    tier: activeTier,
    activePlanName,
  } = useSubscription();

  const [plans, setPlans] = useState([]);
  const [currentSubscription, setCurrentSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [plansError, setPlansError] = useState("");
  const [subscribing, setSubscribing] = useState(null);
  const [message, setMessage] = useState(null);

  const loadSubscriptionPage = async () => {
    setPlansError("");
    try {
      const [plansData, subData] = await Promise.allSettled([
        getPlans(),
        getMySubscription(),
      ]);

      if (plansData.status === "fulfilled") {
        const rawPlans = Array.isArray(plansData.value)
          ? plansData.value
          : plansData.value?.results || [];
        const sorted = [...rawPlans].sort(
          (a, b) => parseFloat(a.price) - parseFloat(b.price)
        );
        setPlans(sorted);
        if (sorted.length === 0) {
          setPlansError("No active subscription plans were returned by the server.");
        }
      } else {
        setPlansError(
          plansData.reason?.message || "Unable to load subscription plans from the server."
        );
      }

      if (subData.status === "fulfilled" && subData.value) {
        setCurrentSubscription(subData.value);
      }
    } catch (err) {
      console.error("Failed to load subscription data", err);
      setPlansError(err.message || "Failed to load subscription plans.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubscriptionPage();
  }, []);

  useEffect(() => {
    if (globalSub) {
      setCurrentSubscription(globalSub);
    }
  }, [globalSub]);

  const handleSubscribe = async (plan) => {
    setSubscribing(plan.id);
    setMessage(null);

    try {
      const result = await subscribeToPlan(plan.id);
      setCurrentSubscription(result);
      // Immediately refresh permissions across the entire app
      await refreshSubscription();
      window.dispatchEvent(new Event("subscription_updated"));

      setMessage({
        type: "success",
        text: `🎉 Successfully switched to the ${plan.name}! Your Admin sidebar and feature access have been updated immediately.`,
      });
    } catch (err) {
      setMessage({
        type: "error",
        text: err.message || "Subscription update failed. Please try again.",
      });
    } finally {
      setSubscribing(null);
    }
  };

  const isPopular = (name) =>
    name?.toLowerCase().includes("professional") ||
    name?.toLowerCase().includes("premium");

  const isCurrentPlan = (plan) => {
    // Check by plan ID or name match with active status
    if (!currentSubscription && activeTier === "free" && parseFloat(plan.price) === 0) {
      return true;
    }
    if (currentSubscription?.is_active) {
      return currentSubscription?.plan?.id === plan.id;
    }
    // If not active or expired, only Free is current
    return parseFloat(plan.price) === 0;
  };

  const getPlanTierKey = (planName) => {
    return getTierFromPlanName(planName);
  };

  const renderFeaturesList = (plan) => {
    const tierKey = getPlanTierKey(plan.name);
    const featureData = PLAN_FEATURE_MAP[tierKey] || PLAN_FEATURE_MAP.free;

    return (
      <ul className="plan-features">
        {featureData.included.map((feature, idx) => (
          <li key={`inc-${idx}`}>
            <Check size={16} className="feature-check" />
            <span style={{ fontWeight: 500, color: "#1e293b" }}>{feature}</span>
          </li>
        ))}
        {featureData.locked.map((feature, idx) => (
          <li key={`lock-${idx}`} style={{ opacity: 0.55, color: "#94a3b8" }}>
            <Lock size={15} style={{ flexShrink: 0, marginTop: 2, color: "#94a3b8" }} />
            <span style={{ textDecoration: "line-through" }}>{feature}</span>
          </li>
        ))}
      </ul>
    );
  };

  if (loading) {
    return (
      <div className="subscription-page">
        <div className="subscription-header">
          <h1>Choose Your Plan</h1>
          <p>Loading available plans and permissions...</p>
        </div>
      </div>
    );
  }

  const currentPrice = currentSubscription?.plan
    ? parseFloat(currentSubscription.plan.price)
    : 0;

  return (
    <div className="subscription-page">
      <div className="subscription-header">
        <h1>Subscription & Plan Access</h1>
        <p>Unlock workforce modules instantly with dynamic plan-based access control.</p>
      </div>

      {/* Redirect Notice if navigated from locked URL */}
      {location.state?.upgradePrompt && (
        <div
          style={{
            maxWidth: 1280,
            margin: "0 auto 24px",
            background: "#fffbeb",
            border: "1px solid #fef3c7",
            color: "#b45309",
            padding: "14px 20px",
            borderRadius: 12,
            fontSize: 14,
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            gap: 12,
            boxShadow: "0 4px 14px rgba(180, 83, 9, 0.08)",
          }}
        >
          <AlertTriangle size={20} color="#d97706" style={{ flexShrink: 0 }} />
          <span>{location.state.upgradePrompt}</span>
        </div>
      )}

      {/* Current Active Plan Overview Card */}
      <div
        style={{
          maxWidth: 1280,
          margin: "0 auto 30px",
          background: "#ffffff",
          border: "1px solid #e2e7ef",
          borderRadius: 14,
          padding: "20px 24px",
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          boxShadow: "0 4px 18px rgba(20, 33, 61, 0.05)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 46,
              height: 46,
              borderRadius: 12,
              background: "rgba(31, 138, 112, 0.12)",
              color: "#1f8a70",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ShieldCheck size={26} />
          </div>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: 13, color: "#5c6b7a", fontWeight: 500 }}>Current Active Plan:</span>
              <strong style={{ fontSize: 17, color: "#14213d", fontFamily: "Sora, sans-serif" }}>
                {currentSubscription?.plan?.name || activePlanName || "Free Plan"}
              </strong>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  padding: "2px 9px",
                  borderRadius: 10,
                  background:
                    currentSubscription?.status === "active" || (!currentSubscription && activeTier === "free")
                      ? "rgba(31, 138, 112, 0.14)"
                      : "rgba(196, 67, 47, 0.14)",
                  color:
                    currentSubscription?.status === "active" || (!currentSubscription && activeTier === "free")
                      ? "#1f8a70"
                      : "#c4432f",
                }}
              >
                {currentSubscription?.status === "active" ? "Active" : currentSubscription?.status || "Active (Free)"}
              </span>
            </div>
            <div style={{ fontSize: 12.5, color: "#8a97a6", marginTop: 4 }}>
              Plan Price:{" "}
              <strong style={{ color: "#14213d" }}>
                ₹{currentPrice.toLocaleString("en-IN")}
                {currentPrice > 0 ? "/month" : " (Free Forever)"}
              </strong>
              {currentSubscription?.end_date && (
                <>
                  {" "}
                  • Expiry Date:{" "}
                  <strong style={{ color: "#14213d" }}>
                    {new Date(currentSubscription.end_date).toLocaleDateString()}
                  </strong>
                </>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span
            style={{
              fontSize: 12.5,
              fontWeight: 600,
              color: "#1f8a70",
              background: "#e4f3ef",
              padding: "8px 14px",
              borderRadius: 8,
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Sparkles size={14} /> Instant Access: Select any plan below to upgrade or downgrade
          </span>
        </div>
      </div>

      {message && (
        <div className={`subscription-message ${message.type}`}>
          {message.text}
        </div>
      )}

      {plansError && (
        <div className="subscription-message error" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
          <span>{plansError}</span>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              loadSubscriptionPage();
            }}
            style={{
              padding: "6px 12px",
              borderRadius: 6,
              border: "1px solid #a43221",
              background: "#fff",
              color: "#a43221",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Four Subscription Plan Cards */}
      <div className="subscription-container">
        {plans.map((plan) => {
          const priceNum = parseFloat(plan.price);
          const isFree = priceNum === 0;
          const isCurrent = isCurrentPlan(plan);
          const popular = isPopular(plan.name);
          const planTierKey = getPlanTierKey(plan.name);
          const planRank = TIER_RANK[planTierKey] || 1;
          const activeRank = TIER_RANK[activeTier] || 1;
          const isUpgrade = planRank > activeRank;
          const isDowngrade = planRank < activeRank;

          return (
            <div
              className={`subscription-card ${popular ? "popular-plan" : ""} ${
                isCurrent ? "current-plan" : ""
              }`}
              key={plan.id}
            >
              {isCurrent && (
                <div className="current-badge">
                  <ShieldCheck size={13} /> Active Plan
                </div>
              )}
              {!isCurrent && popular && (
                <div className="popular-badge">
                  <Sparkles size={13} /> Most Popular
                </div>
              )}
              {!isCurrent && !popular && (isFree || plan.is_default) && (
                <div className="default-badge">Free Forever</div>
              )}

              <h2>{plan.name}</h2>

              <div className="plan-price">
                {isFree ? (
                  <>
                    <span className="free-price">₹0</span>
                    <small>/ Free Forever</small>
                  </>
                ) : (
                  <>
                    <span>₹{priceNum.toLocaleString("en-IN")}</span>
                    <small>
                      /{plan.duration_months === 1 ? "month" : `${plan.duration_months} mo`}
                    </small>
                  </>
                )}
              </div>

              {/* Custom Plan Features List */}
              {renderFeaturesList(plan)}

              <button
                onClick={() => handleSubscribe(plan)}
                className="subscribe-btn"
                disabled={subscribing === plan.id || isCurrent}
                style={{
                  background: isCurrent
                    ? "#e2e8f0"
                    : isUpgrade
                    ? "#1f8a70"
                    : "#14213d",
                  color: isCurrent ? "#8a97a6" : "#ffffff",
                }}
              >
                {subscribing === plan.id ? (
                  "Processing & Unlocking..."
                ) : isCurrent ? (
                  "Current Active Plan"
                ) : isUpgrade ? (
                  `Upgrade to ${plan.name}`
                ) : isDowngrade ? (
                  `Downgrade to ${plan.name}`
                ) : isFree ? (
                  "Start Free"
                ) : (
                  "Subscribe Now"
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SubscriptionPage;
