from decimal import Decimal

CANONICAL_PLANS = [
    {
        "tier_keyword": "free",
        "name": "Free Plan",
        "price": Decimal("0.00"),
        "duration_months": 12,
        "is_active": True,
        "is_default": True,
        "description": (
            "• Dashboard Overview\n"
            "• Subscription Management\n"
            "• Employees Directory & Profiles\n"
            "• Daily Attendance Tracking\n"
            "• Leave Approvals & Management\n"
            "• General System Settings"
        ),
    },
    {
        "tier_keyword": "starter",
        "name": "Starter Plan",
        "price": Decimal("1000.00"),
        "duration_months": 1,
        "is_active": True,
        "is_default": False,
        "description": (
            "• All Free Plan Features\n"
            "• Payroll & Salary Management\n"
            "• Salary Slips & Allowances\n"
            "• Attendance & Leave Tracking\n"
            "• Employee Directory\n"
            "• General System Settings"
        ),
    },
    {
        "tier_keyword": "professional",
        "name": "Professional Plan",
        "price": Decimal("1500.00"),
        "duration_months": 1,
        "is_active": True,
        "is_default": False,
        "description": (
            "• All Starter Plan Features\n"
            "• Department Management & Structure\n"
            "• Automated Payroll Processing\n"
            "• Attendance & Leave Tracking\n"
            "• Employee Directory\n"
            "• General System Settings"
        ),
    },
    {
        "tier_keyword": "enterprise",
        "name": "Enterprise Plan",
        "price": Decimal("2000.00"),
        "duration_months": 1,
        "is_active": True,
        "is_default": False,
        "description": (
            "• All Professional Plan Features\n"
            "• Recruitment & Candidate Pipeline\n"
            "• Performance Reviews & Goal Tracking\n"
            "• Department Management\n"
            "• Full Payroll & Salary Slips\n"
            "• General System Settings"
        ),
    },
]


def ensure_default_plans(plan_model=None):
    """
    Idempotently ensures all four canonical subscription plans exist and are active
    without duplicating existing plans or overwriting existing prices/descriptions.
    """
    if plan_model is None:
        from .models import Plan
        plan_model = Plan

    for spec in CANONICAL_PLANS:
        existing = (
            plan_model.objects.filter(name__icontains=spec["tier_keyword"])
            .order_by("id")
            .first()
        )
        if existing:
            if not existing.is_active:
                existing.is_active = True
                existing.save(update_fields=["is_active"])
            continue

        plan_model.objects.create(
            name=spec["name"],
            price=spec["price"],
            duration_months=spec["duration_months"],
            is_active=spec["is_active"],
            is_default=spec["is_default"],
            description=spec["description"],
        )
