from datetime import date, timedelta
import pytest
from app import create_app
from app.extensions import db, bcrypt
from app.models import User, Category, Product, StudentVerification


@pytest.fixture()
def app():
    application = create_app("testing")
    with application.app_context():
        db.create_all()
        pw = bcrypt.generate_password_hash("StrongPass123!").decode("utf-8")
        admin = User(
            full_name="Test Admin",
            email="admin@test.edu",
            password_hash=pw,
            college_name="RentCircle",
            role="admin",
            is_email_verified=True,
            verification_status="approved",
        )
        owner = User(
            full_name="Maya Owner",
            email="owner@mit.edu",
            password_hash=pw,
            college_name="MIT Campus",
            campus_location="North Quad",
            role="owner",
            is_email_verified=True,
            verification_status="approved",
        )
        renter = User(
            full_name="Alex Renter",
            email="renter@mit.edu",
            password_hash=pw,
            college_name="MIT Campus",
            campus_location="Westgate",
            role="customer",
            is_email_verified=True,
            verification_status="unverified",
        )
        cat = Category(name="Laptops", slug="laptops", icon="Laptop", sort_order=1)
        db.session.add_all([admin, owner, renter, cat])
        db.session.commit()
        yield application
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


def login(client, email, password="StrongPass123!", admin=False):
    url = "/api/auth/admin/login" if admin else "/api/auth/login"
    res = client.post(url, json={"email": email, "password": password})
    return res


def auth_header(token):
    return {"Authorization": f"Bearer {token}"}


def test_health(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.get_json()["success"] is True


def test_register_login_and_refresh(client):
    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Jordan Lee",
            "email": "jordan@mit.edu",
            "college_name": "MIT Campus",
            "password": "Password123!",
            "role": "owner",
        },
    )
    assert reg.status_code == 201
    data = reg.get_json()["data"]
    assert "access_token" in data
    assert data["user"]["verification_status"] == "unverified"

    # Duplicate email rejected
    dup = client.post(
        "/api/auth/register",
        json={
            "full_name": "Jordan Lee",
            "email": "jordan@mit.edu",
            "college_name": "MIT Campus",
            "password": "Password123!",
        },
    )
    assert dup.status_code == 409

    # Login
    log = login(client, "jordan@mit.edu", "Password123!")
    assert log.status_code == 200
    ref_token = log.get_json()["data"]["refresh_token"]

    # Refresh rotates token
    ref_res = client.post("/api/auth/refresh", headers=auth_header(ref_token))
    assert ref_res.status_code == 200
    # Old refresh token should now be revoked
    ref_again = client.post("/api/auth/refresh", headers=auth_header(ref_token))
    assert ref_again.status_code == 401


def test_admin_portal_access_control(client, app):
    renter_tok = login(client, "renter@mit.edu").get_json()["data"]["access_token"]
    # Student cannot hit admin login or admin routes
    assert login(client, "renter@mit.edu", admin=True).status_code == 403
    assert client.get("/api/dashboards/admin", headers=auth_header(renter_tok)).status_code == 403

    admin_tok = login(client, "admin@test.edu", admin=True).get_json()["data"]["access_token"]
    dash = client.get("/api/dashboards/admin", headers=auth_header(admin_tok))
    assert dash.status_code == 200
    assert dash.get_json()["data"]["stats"]["total_students"] == 2

    # Username login for admin (e.g. YS / YS28)
    with app.app_context():
        pw = bcrypt.generate_password_hash("YS28").decode("utf-8")
        db.session.add(
            User(
                full_name="YS Admin",
                username="YS",
                email="ys@test.edu",
                password_hash=pw,
                college_name="RentCircle",
                role="admin",
                is_email_verified=True,
                verification_status="approved",
            )
        )
        db.session.commit()
    ys_login = login(client, "YS", "YS28", admin=True)
    assert ys_login.status_code == 200
    assert ys_login.get_json()["data"]["user"]["username"] == "YS"


def test_unverified_student_cannot_publish_product(client, app):
    with app.app_context():
        cat_id = Category.query.filter_by(slug="laptops").first().id

    renter_tok = login(client, "renter@mit.edu").get_json()["data"]["access_token"]
    res = client.post(
        "/api/products",
        headers=auth_header(renter_tok),
        json={
            "title": "Blocked Laptop",
            "category_id": cat_id,
            "description": "Should fail because user is unverified.",
            "daily_price": 15,
            "college_name": "MIT Campus",
            "campus_location": "North Quad",
        },
    )
    assert res.status_code == 403


def test_full_product_booking_payment_review_flow(client, app):
    with app.app_context():
        cat_id = Category.query.filter_by(slug="laptops").first().id

    owner_tok = login(client, "owner@mit.edu").get_json()["data"]["access_token"]
    renter_tok = login(client, "renter@mit.edu").get_json()["data"]["access_token"]
    admin_tok = login(client, "admin@test.edu", admin=True).get_json()["data"]["access_token"]

    # 1. Owner creates listing -> pending
    create_res = client.post(
        "/api/products",
        headers=auth_header(owner_tok),
        json={
            "title": "ThinkPad X1 Carbon",
            "category_id": cat_id,
            "description": "Ultralight business laptop for coding and lectures.",
            "daily_price": 15,
            "weekly_price": 80,
            "security_deposit": 50,
            "college_name": "MIT Campus",
            "campus_location": "North Quad",
        },
    )
    assert create_res.status_code == 201
    product_id = create_res.get_json()["data"]["product"]["id"]

    # Pending product hidden from public marketplace
    pub_list = client.get("/api/products").get_json()["data"]["products"]
    assert all(p["id"] != product_id for p in pub_list)

    # 2. Admin approves product
    app_res = client.post(
        f"/api/admin/products/{product_id}/review",
        headers=auth_header(admin_tok),
        json={"decision": "approved", "feedback": "Looks great!"},
    )
    assert app_res.status_code == 200

    # Now searchable in marketplace
    search_res = client.get("/api/products?q=ThinkPad")
    assert search_res.status_code == 200
    assert len(search_res.get_json()["data"]["products"]) == 1

    # 3. Renter creates booking
    s_date = (date.today() + timedelta(days=2)).isoformat()
    e_date = (date.today() + timedelta(days=4)).isoformat()
    bk_res = client.post(
        "/api/bookings",
        headers=auth_header(renter_tok),
        json={
            "product_id": product_id,
            "start_date": s_date,
            "end_date": e_date,
            "renter_name": "Alex Renter",
            "renter_email": "renter@mit.edu",
        },
    )
    assert bk_res.status_code == 201
    booking = bk_res.get_json()["data"]["booking"]
    assert booking["duration_days"] == 3
    assert booking["rental_subtotal"] == 45.0

    # 4. Payment create order + tamper check + valid HMAC verify
    ord_res = client.post(
        "/api/payments/create-order",
        headers=auth_header(renter_tok),
        json={"booking_id": booking["id"], "payment_method": "upi"},
    )
    assert ord_res.status_code == 201
    checkout = ord_res.get_json()["data"]["checkout"]

    # Bad signature rejected
    bad_pay = client.post(
        "/api/payments/verify",
        headers=auth_header(renter_tok),
        json={
            "gateway_order_id": checkout["gateway_order_id"],
            "transaction_id": checkout["demo_transaction_id"],
            "signature": "forged-bad-signature",
        },
    )
    assert bad_pay.status_code == 403

    # Valid signature succeeds and confirms booking
    good_pay = client.post(
        "/api/payments/verify",
        headers=auth_header(renter_tok),
        json={
            "gateway_order_id": checkout["gateway_order_id"],
            "transaction_id": checkout["demo_transaction_id"],
            "signature": checkout["demo_signature"],
        },
    )
    assert good_pay.status_code == 200
    assert good_pay.get_json()["data"]["booking"]["status"] == "confirmed"

    # 5. Overlapping booking MUST be blocked
    overlap = client.post(
        "/api/bookings",
        headers=auth_header(renter_tok),
        json={
            "product_id": product_id,
            "start_date": s_date,
            "end_date": e_date,
            "renter_name": "Alex Renter",
            "renter_email": "renter@mit.edu",
        },
    )
    assert overlap.status_code == 409

    # 6. Review blocked before completion
    early_rev = client.post(
        "/api/reviews",
        headers=auth_header(renter_tok),
        json={"booking_id": booking["id"], "rating": 5, "comment": "Too early"},
    )
    assert early_rev.status_code == 400

    # 7. Owner completes booking -> renter reviews -> duplicate blocked
    comp = client.post(
        f"/api/bookings/{booking['id']}/action",
        headers=auth_header(owner_tok),
        json={"action": "complete"},
    )
    assert comp.status_code == 200

    rev = client.post(
        "/api/reviews",
        headers=auth_header(renter_tok),
        json={"booking_id": booking["id"], "rating": 5, "comment": "Awesome laptop!"},
    )
    assert rev.status_code == 201

    dup_rev = client.post(
        "/api/reviews",
        headers=auth_header(renter_tok),
        json={"booking_id": booking["id"], "rating": 4, "comment": "Duplicate!"},
    )
    assert dup_rev.status_code == 409

    # 8. Dashboards reflect real DB aggregates
    st_dash = client.get("/api/dashboards/student", headers=auth_header(owner_tok))
    assert st_dash.status_code == 200
    assert st_dash.get_json()["data"]["stats"]["total_earnings"] == 45.0


def test_unauthorized_and_invalid_inputs(client):
    assert client.get("/api/users/profile").status_code == 401
    assert client.post("/api/auth/login", json={"email": "not-an-email"}).status_code == 422
    assert client.get("/api/products/99999").status_code == 404
