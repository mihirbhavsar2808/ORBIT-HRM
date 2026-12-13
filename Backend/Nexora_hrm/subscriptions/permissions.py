from rest_framework.permissions import BasePermission, SAFE_METHODS
from .models import Subscription

# Tier rankings for hierarchical plan access:
# Free (1) < Starter (2) < Professional (3) < Enterprise (4)
TIER_RANK = {
    "free": 1,
    "starter": 2,
    "professional": 3,
    "enterprise": 4,
}

# Features unlocked at each plan tier
TIER_ALLOWED_MODULES = {
    "free": [
        "dashboard",
        "subscription",
        "employees",
        "attendance",
        "leave",
        "settings",
    ],
    "starter": [
        "dashboard",
        "subscription",
        "employees",
        "attendance",
        "leave",
        "payroll",
        "settings",
    ],
    "professional": [
        "dashboard",
        "subscription",
        "employees",
        "attendance",
        "leave",
        "payroll",
        "departments",
        "settings",
    ],
    "enterprise": [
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
}


def get_user_plan_tier(user):
    """
    Returns the normalized tier name: 'free', 'starter', 'professional', or 'enterprise'.
    Strictly derived from the user's active subscription in the database.
    If the subscription is expired, cancelled, or missing, falls back to 'free'.
    """
    if not user or not user.is_authenticated:
        return "free"

    try:
        subscription = user.subscription
        # If expired or inactive, restrict to Free Plan features
        if not subscription.check_expiry() or subscription.status != "active":
            return "free"

        plan_name = (subscription.plan.name or "").lower()
        if "enterprise" in plan_name:
            return "enterprise"
        elif "professional" in plan_name:
            return "professional"
        elif "starter" in plan_name:
            return "starter"
        return "free"
    except Exception:
        # Check company-wide active subscription if individual doesn't exist
        try:
            sub = Subscription.objects.filter(status="active").first()
            if sub and sub.check_expiry():
                plan_name = (sub.plan.name or "").lower()
                if "enterprise" in plan_name:
                    return "enterprise"
                elif "professional" in plan_name:
                    return "professional"
                elif "starter" in plan_name:
                    return "starter"
        except Exception:
            pass
        return "free"


def has_plan_access(user, required_tier):
    """
    Checks if the user's active plan meets or exceeds the required tier level.
    """
    user_tier = get_user_plan_tier(user)
    return TIER_RANK.get(user_tier, 1) >= TIER_RANK.get(required_tier, 1)


def get_allowed_features_for_tier(tier):
    """
    Returns the list of module keys allowed for a given tier.
    """
    return TIER_ALLOWED_MODULES.get(tier, TIER_ALLOWED_MODULES["free"])


class HasActiveSubscription(BasePermission):
    """
    Ensures the user has an active, valid subscription (including default Free plan).
    """
    message = "Your subscription has expired or is inactive. Please renew your subscription."

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        try:
            subscription = request.user.subscription
            return subscription.check_expiry()
        except Subscription.DoesNotExist:
            return True


class RequiresStarterPlan(BasePermission):
    """
    Requires Starter Plan (₹1,000/mo) or higher (Professional, Enterprise).
    Applies to Payroll.
    """
    message = "The Payroll module requires a Starter Plan or higher. Please upgrade your subscription to access this feature."

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        return has_plan_access(request.user, "starter")


class RequiresProfessionalPlan(BasePermission):
    """
    Requires Professional Plan (₹1,500/mo) or higher (Enterprise).
    Applies to Departments module.
    Read-only SAFE_METHODS (GET) are permitted for Employee/Attendance dropdown references.
    Write methods (POST, PUT, PATCH, DELETE) require Professional+.
    """
    message = "The Departments module requires a Professional Plan or higher. Please upgrade your subscription to access this feature."

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        # Allow SAFE_METHODS (GET) for employee forms/filters, restrict write actions
        if request.method in SAFE_METHODS:
            return True

        return has_plan_access(request.user, "professional")


class RequiresEnterprisePlan(BasePermission):
    """
    Requires Enterprise Plan (₹2,000/mo).
    Applies to Recruitment and Performance Review modules.
    """
    message = "This module requires an Enterprise Plan. Please upgrade your subscription to access Recruitment and Performance features."

    def has_permission(self, request, view):
        if not request.user or not request.user.is_authenticated:
            return False

        return has_plan_access(request.user, "enterprise")
