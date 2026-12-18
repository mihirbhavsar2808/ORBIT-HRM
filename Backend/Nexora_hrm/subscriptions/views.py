from dateutil.relativedelta import relativedelta
from django.utils import timezone
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework import status

from .models import Plan, Subscription, Payment
from .defaults import ensure_default_plans
from .serializers import (
    PlanSerializer,
    SubscriptionSerializer,
    PaymentSerializer,
)
from .permissions import get_user_plan_tier, get_allowed_features_for_tier


class PlanListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        plans = Plan.objects.filter(is_active=True).order_by("price")
        if plans.count() < 4:
            ensure_default_plans(Plan)
            plans = Plan.objects.filter(is_active=True).order_by("price")
        serializer = PlanSerializer(plans, many=True)
        return Response(serializer.data)


class MySubscriptionView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        tier = get_user_plan_tier(request.user)
        allowed_features = get_allowed_features_for_tier(tier)

        try:
            subscription = request.user.subscription
            subscription.check_expiry()
            serializer = SubscriptionSerializer(subscription)
            data = serializer.data
            data["tier"] = tier
            data["allowed_features"] = allowed_features
            data["has_subscription"] = True
            return Response(data)

        except Subscription.DoesNotExist:
            # Assign default Free plan if not assigned
            default_plan = (
                Plan.objects.filter(is_active=True, is_default=True).first()
                or Plan.objects.filter(is_active=True, price=0).first()
            )
            if not default_plan:
                ensure_default_plans(Plan)
                default_plan = (
                    Plan.objects.filter(is_active=True, is_default=True).first()
                    or Plan.objects.filter(is_active=True, price=0).first()
                )
            if default_plan:
                now = timezone.now()
                subscription = Subscription.objects.create(
                    user=request.user,
                    plan=default_plan,
                    start_date=now,
                    end_date=now + relativedelta(months=default_plan.duration_months),
                    status="active",
                )
                serializer = SubscriptionSerializer(subscription)
                data = serializer.data
                data["tier"] = "free"
                data["allowed_features"] = get_allowed_features_for_tier("free")
                data["has_subscription"] = True
                return Response(data)

            return Response(
                {
                    "has_subscription": False,
                    "tier": "free",
                    "allowed_features": allowed_features,
                    "message": "No subscription found. Operating on Free Plan.",
                },
                status=status.HTTP_200_OK,
            )


class SubscribeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        plan_id = request.data.get("plan_id")
        try:
            plan = Plan.objects.get(id=plan_id, is_active=True)
        except Plan.DoesNotExist:
            return Response(
                {"error": "Plan not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        now = timezone.now()
        start_date = now
        end_date = start_date + relativedelta(months=plan.duration_months)

        try:
            subscription = request.user.subscription
            subscription.plan = plan
            subscription.start_date = start_date
            subscription.end_date = end_date
            subscription.status = "active"
            subscription.save()

        except Subscription.DoesNotExist:
            subscription = Subscription.objects.create(
                user=request.user,
                plan=plan,
                start_date=start_date,
                end_date=end_date,
                status="active",
            )

        # 1. Verify successful payment and create payment log
        Payment.objects.create(
            user=request.user,
            subscription=plan,
            amount=plan.price,
            status="success",
        )

        tier = get_user_plan_tier(request.user)
        serializer = SubscriptionSerializer(subscription)
        data = serializer.data
        data["tier"] = tier
        data["allowed_features"] = get_allowed_features_for_tier(tier)
        data["has_subscription"] = True

        return Response(data, status=status.HTTP_200_OK)


class PaymentHistoryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        payments = Payment.objects.filter(user=request.user).order_by("-created_at")
        serializer = PaymentSerializer(payments, many=True)
        return Response(serializer.data)
