import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { getMySubscription } from "../api/subscriptionApi";

const SubscriptionContext = createContext(null);

// Hierarchical permissions for each plan
export const PLAN_PERMISSIONS = {
  free: [
    "dashboard",
    "subscription",
    "employees",
    "attendance",
    "leave",
    "settings",
  ],
  starter: [
    "dashboard",
    "subscription",
    "employees",
    "attendance",
    "leave",
    "payroll",
    "settings",
  ],
  professional: [
    "dashboard",
    "subscription",
    "employees",
    "attendance",
    "leave",
    "payroll",
    "departments",
    "settings",
  ],
  enterprise: [
    "dashboard",
    "subscription",
    "employees",
    "attendance",
    "leave",
    "payroll",
    "departments",
    "recruitment",
    "performance",
    "settings",
  ],
};

export const TIER_RANK = {
  free: 1,
  starter: 2,
  professional: 3,
  enterprise: 4,
};

export function getTierFromPlanName(name) {
  if (!name || typeof name !== "string") return "free";
  const lower = name.toLowerCase();
  if (lower.includes("enterprise")) return "enterprise";
  if (lower.includes("professional")) return "professional";
  if (lower.includes("starter")) return "starter";
  return "free";
}

export function SubscriptionProvider({ children }) {
  const [subscription, setSubscription] = useState(null);
  const [tier, setTier] = useState("free");
  const [loading, setLoading] = useState(true);

  const determineTier = useCallback((sub) => {
    if (!sub || !sub.is_active || sub.status !== "active") {
      return "free";
    }
    if (sub.tier) return sub.tier;
    return getTierFromPlanName(sub.plan?.name);
  }, []);

  const refreshSubscription = useCallback(async () => {
    const token = localStorage.getItem("orbit_access_token") || localStorage.getItem("nexora_access_token");
    if (!token) {
      setSubscription(null);
      setTier("free");
      setLoading(false);
      return null;
    }

    try {
      const data = await getMySubscription();
      if (data && data.plan) {
        setSubscription(data);
        const resolvedTier = determineTier(data);
        setTier(resolvedTier);
        return data;
      } else {
        setSubscription(null);
        setTier("free");
        return null;
      }
    } catch (err) {
      console.warn("Could not fetch active subscription:", err);
      // Fallback: check stored user
      try {
        const rawUser = localStorage.getItem("orbit_user") || localStorage.getItem("nexora_user");
        if (rawUser) {
          const u = JSON.parse(rawUser);
          if (u.subscription) {
            setSubscription(u.subscription);
            setTier(determineTier(u.subscription));
            return u.subscription;
          }
        }
      } catch {
        // ignore
      }
      setTier("free");
      return null;
    } finally {
      setLoading(false);
    }
  }, [determineTier]);

  useEffect(() => {
    refreshSubscription();

    // Listen for custom subscription update events
    const handleSubscriptionUpdated = () => {
      refreshSubscription();
    };
    window.addEventListener("subscription_updated", handleSubscriptionUpdated);
    return () => {
      window.removeEventListener("subscription_updated", handleSubscriptionUpdated);
    };
  }, [refreshSubscription]);

  const hasAccess = useCallback(
    (pageKey) => {
      if (!pageKey) return false;
      const allowed = PLAN_PERMISSIONS[tier] || PLAN_PERMISSIONS.free;
      return allowed.includes(pageKey.toLowerCase());
    },
    [tier]
  );

  const activePlanName = subscription?.plan?.name || (tier === "enterprise" ? "Enterprise Plan" : tier === "professional" ? "Professional Plan" : tier === "starter" ? "Starter Plan" : "Free Plan");

  const value = {
    subscription,
    tier,
    activePlanName,
    allowedPages: PLAN_PERMISSIONS[tier] || PLAN_PERMISSIONS.free,
    hasAccess,
    refreshSubscription,
    loading,
  };

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const context = useContext(SubscriptionContext);
  if (!context) {
    throw new Error("useSubscription must be used within a SubscriptionProvider");
  }
  return context;
}

