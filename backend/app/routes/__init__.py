from app.routes.auth_routes import auth_bp
from app.routes.user_routes import user_bp
from app.routes.product_routes import product_bp
from app.routes.booking_routes import booking_bp
from app.routes.payment_routes import payment_bp
from app.routes.notification_routes import notification_bp
from app.routes.review_routes import review_bp
from app.routes.dashboard_routes import dashboard_bp
from app.routes.admin_routes import admin_bp

ALL_BLUEPRINTS = [
    auth_bp,
    user_bp,
    product_bp,
    booking_bp,
    payment_bp,
    notification_bp,
    review_bp,
    dashboard_bp,
    admin_bp,
]
