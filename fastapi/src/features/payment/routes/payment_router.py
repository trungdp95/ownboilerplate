from fastapi import APIRouter, Depends

from core.middleware.auth_deps import require_auth
from features.payment.controllers.payment_controller import (
    cancel_payment,
    create_payment,
    get_payment,
)

router = APIRouter(prefix="/api/payments", tags=["payment"])

# POST /api/payments — create payment request + return QR
router.add_api_route("/", create_payment, methods=["POST"], dependencies=[Depends(require_auth)])

# GET /api/payments/:id — poll payment status
router.add_api_route("/{request_id}", get_payment, methods=["GET"], dependencies=[Depends(require_auth)])

# POST /api/payments/:id/cancel — cancel pending request
router.add_api_route(
    "/{request_id}/cancel", cancel_payment, methods=["POST"], dependencies=[Depends(require_auth)]
)
