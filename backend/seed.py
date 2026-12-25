from datetime import date, datetime, timedelta, timezone
from app import create_app
from app.extensions import db, bcrypt
from app.models import (
    User,
    StudentVerification,
    Category,
    Product,
    ProductImage,
    ProductAvailability,
    Booking,
    Payment,
    Review,
    Notification,
    Message,
    Complaint,
    AdminLog,
    Wishlist,
)


def seed(target_app=None):
    app = target_app or create_app()
    with app.app_context():
        db.create_all()

        pw = lambda raw: bcrypt.generate_password_hash(raw).decode("utf-8")

        if User.query.filter_by(email="admin@rentcircle.edu").first():
            if not User.query.filter_by(username="YS").first():
                db.session.add(
                    User(
                        full_name="Yash Shinde",
                        username="YS",
                        email="ys@rentcircle.in",
                        password_hash=pw("YS28"),
                        college_name="RentCircle Nashik",
                        campus_location="Gangapur Road, Nashik",
                        student_id="ADMIN-YS",
                        role="admin",
                        is_email_verified=True,
                        verification_status="approved",
                        avatar_url="/images/avatar-alex.png",
                    )
                )
                db.session.commit()
            print("Database already seeded. Skipping.")
            return

        now = datetime.now(timezone.utc).replace(tzinfo=None)

        # --- Users (Indian Names & Campuses) ---
        admin_ys = User(
            full_name="Yash Shinde",
            username="YS",
            email="ys@rentcircle.in",
            password_hash=pw("YS28"),
            phone="+91 98201 00100",
            college_name="RentCircle Nashik",
            campus_location="Gangapur Road, Nashik",
            student_id="ADMIN-YS",
            role="admin",
            is_email_verified=True,
            verification_status="approved",
            avatar_url="/images/avatar-alex.png",
        )
        admin = User(
            full_name="Sneha Deshmukh",
            email="admin@rentcircle.edu",
            password_hash=pw("Admin@12345"),
            phone="+91 98201 00200",
            college_name="RentCircle Nashik",
            campus_location="Gangapur Road, Nashik",
            student_id="ADMIN-001",
            role="admin",
            is_email_verified=True,
            verification_status="approved",
            avatar_url="/images/avatar-maya.png",
        )
        ananya = User(
            full_name="Ananya Sharma",
            email="ananya.sharma@kbtcoe.org",
            password_hash=pw("Student@12345"),
            phone="+91 98204 11223",
            college_name="KBT College of Engineering, Nashik",
            campus_location="Gangapur Road · KBTCOE Nashik",
            student_id="KBT-240104",
            role="owner",
            is_email_verified=True,
            verification_status="approved",
            avatar_url="/images/avatar-maya.png",
            bio="CS & Design junior sharing clean tech and studio gear with fellow students.",
            rating_avg=4.9,
            rating_count=24,
        )
        rohan = User(
            full_name="Rohan Kulkarni",
            email="rohan.kulkarni@kbtcoe.org",
            password_hash=pw("Student@12345"),
            phone="+91 98204 33445",
            college_name="KBT College of Engineering, Nashik",
            campus_location="Computer Dept · KBTCOE Nashik",
            student_id="KBT-240219",
            role="owner",
            is_email_verified=True,
            verification_status="approved",
            avatar_url="/images/avatar-alex.png",
            bio="Media & Design grad student renting cameras, lenses, and audio kits.",
            rating_avg=5.0,
            rating_count=18,
        )
        arjun = User(
            full_name="Arjun Mehta",
            email="arjun.mehta@kkwagh.edu.in",
            password_hash=pw("Student@12345"),
            phone="+91 98204 55667",
            college_name="KKWIEER Nashik",
            campus_location="Panchavati · KKWIEER Nashik",
            student_id="KKW-240520",
            role="customer",
            is_email_verified=True,
            verification_status="pending",
            avatar_url="/images/avatar-alex.png",
            bio="Engineering sophomore looking to rent gear for hackathons and college fests.",
            rating_avg=4.8,
            rating_count=6,
        )
        priya = User(
            full_name="Priya Nair",
            email="priya.nair@metbhujbalknowledgecity.ac.in",
            password_hash=pw("Student@12345"),
            phone="+91 98204 77889",
            college_name="MET BKC Nashik",
            campus_location="Adgaon · MET BKC Nashik",
            student_id="MET-240329",
            role="owner",
            is_email_verified=True,
            verification_status="approved",
            avatar_url="/images/avatar-maya.png",
            rating_avg=4.8,
            rating_count=15,
        )
        kavya = User(
            full_name="Kavya Iyer",
            email="kavya.iyer@ges-coengg.org",
            password_hash=pw("Student@12345"),
            phone="+91 98204 99001",
            college_name="GES R. H. Sapat COE, Nashik",
            campus_location="College Road · GES Nashik",
            student_id="GES-240614",
            role="owner",
            is_email_verified=True,
            verification_status="approved",
            avatar_url="/images/avatar-maya.png",
            rating_avg=4.8,
            rating_count=15,
        )
        db.session.add_all([admin_ys, admin, ananya, rohan, arjun, priya, kavya])
        db.session.flush()

        # --- Verifications ---
        db.session.add_all([
            StudentVerification(
                user_id=ananya.id,
                full_name=ananya.full_name,
                college_name=ananya.college_name,
                college_email=ananya.email,
                student_id=ananya.student_id,
                document_filename="student-id-sample.png",
                document_mime="image/png",
                status="approved",
                reviewed_by=admin_ys.id,
                reviewed_at=now - timedelta(days=12),
                submitted_at=now - timedelta(days=13),
            ),
            StudentVerification(
                user_id=arjun.id,
                full_name=arjun.full_name,
                college_name=arjun.college_name,
                college_email=arjun.email,
                student_id=arjun.student_id,
                document_filename="student-id-sample.png",
                document_mime="image/png",
                status="pending",
                submitted_at=now - timedelta(hours=5),
            ),
        ])

        # --- 10 Required Categories ---
        cat_specs = [
            ("Electronics", "electronics", "Monitor", 1),
            ("Laptops", "laptops", "Laptop", 2),
            ("Mobiles", "mobiles", "Smartphone", 3),
            ("Cameras", "cameras", "Camera", 4),
            ("Books", "books", "BookOpen", 5),
            ("Engineering Equipment", "engineering-equipment", "Cpu", 6),
            ("Calculators", "calculators", "Calculator", 7),
            ("Gaming Accessories", "gaming-accessories", "Gamepad2", 8),
            ("Furniture", "furniture", "Armchair", 9),
            ("Sports Equipment", "sports-equipment", "Bike", 10),
        ]
        cats = {}
        for name, slug, icon, order in cat_specs:
            c = Category(name=name, slug=slug, icon=icon, sort_order=order, is_active=True)
            db.session.add(c)
            cats[slug] = c
        db.session.flush()

        # --- Products (INR Pricing & Indian Campuses) ---
        product_specs = [
            {
                "owner": ananya,
                "cat": "laptops",
                "title": 'MacBook Pro 14" M3 (16GB)',
                "slug": "macbook-pro-14-m3-16gb",
                "desc": "Powerful M3 chip MacBook Pro in mint condition. Ideal for ML assignments, app builds, video editing, and hackathons. Comes with 70W USB-C charger and sleeve.",
                "condition": "Like New",
                "daily": 999,
                "weekly": 5499,
                "deposit": 5000,
                "college": "KBT College of Engineering, Nashik",
                "campus": "Gangapur Road · KBTCOE Nashik",
                "pickup": "Meet at KBTCOE Main Canteen or Reading Hall Desk (9 AM – 8 PM).",
                "featured": True,
                "status": "approved",
                "rating": 4.9,
                "rcount": 24,
                "rentals": 19,
                "views": 342,
                "imgs": ["/images/macbook-pro-14.png", "/images/desk-stand-lamp.png"],
                "specs": {"Chip": "Apple M3", "Memory": "16 GB Unified", "Storage": "512 GB SSD", "Battery": "98% Health"},
                "created_ago_hours": 120,
            },
            {
                "owner": rohan,
                "cat": "cameras",
                "title": "Sony A7 IV + 24-70mm Lens",
                "slug": "sony-a7-iv-24-70mm-lens",
                "desc": "Full-frame 33MP hybrid mirrorless camera with GM II zoom lens, two batteries, 128GB V60 SD card, and padded sling bag. Perfect for college fests & short films.",
                "condition": "Like New",
                "daily": 1499,
                "weekly": 7999,
                "deposit": 6000,
                "college": "KBT College of Engineering, Nashik",
                "campus": "Computer Dept · KBTCOE Nashik",
                "pickup": "KBTCOE Building A atrium, 10 AM – 6 PM.",
                "featured": True,
                "status": "approved",
                "rating": 5.0,
                "rcount": 18,
                "rentals": 16,
                "views": 298,
                "imgs": ["/images/sony-a7-iv.png"],
                "specs": {"Sensor": "33MP Full Frame", "Lens": "24-70mm f/2.8", "Video": "4K 60fps 10-bit", "Extras": "2 Batteries + Bag"},
                "created_ago_hours": 96,
            },
            {
                "owner": kavya,
                "cat": "electronics",
                "title": "iPad Air M2 + Stylus Bundle",
                "slug": "ipad-air-m2-stylus-bundle",
                "desc": "11-inch iPad Air M2 with Apple Pencil Pro and magnetic folio case. Great for lecture notes, digital sketching, and exam prep.",
                "condition": "Like New",
                "daily": 599,
                "weekly": 3299,
                "deposit": 3000,
                "college": "GES R. H. Sapat COE, Nashik",
                "campus": "College Road · GES Nashik",
                "pickup": "GES College Road canteen seating.",
                "featured": True,
                "status": "approved",
                "rating": 4.8,
                "rcount": 15,
                "rentals": 14,
                "views": 245,
                "imgs": ["/images/ipad-air-m2.png"],
                "specs": {"Display": "11-inch Liquid Retina", "Chip": "Apple M2", "Storage": "256 GB", "Included": "Apple Pencil Pro"},
                "created_ago_hours": 72,
            },
            {
                "owner": ananya,
                "cat": "calculators",
                "title": "TI-84 Plus CE Graphing Calc",
                "slug": "ti-84-plus-ce-graphing-calc",
                "desc": "Color-screen TI-84 Plus CE approved for engineering math, calculus, and stats exams. Freshly charged with USB cable included.",
                "condition": "Good",
                "daily": 120,
                "weekly": 600,
                "deposit": 500,
                "college": "KBT College of Engineering, Nashik",
                "campus": "Central Library · KBTCOE Nashik",
                "pickup": "Central Library main entrance steps.",
                "featured": True,
                "status": "approved",
                "rating": 4.9,
                "rcount": 41,
                "rentals": 38,
                "views": 410,
                "imgs": ["/images/ti84-calculator.png"],
                "specs": {"Battery": "Rechargeable Li-ion", "Color": "Black", "Exam Approved": "Yes"},
                "created_ago_hours": 60,
            },
            {
                "owner": priya,
                "cat": "electronics",
                "title": "Sony WH-1000XM5 Headphones",
                "slug": "sony-wh-1000xm5-headphones",
                "desc": "Industry-leading active noise cancellation for deep library focus, train rides, and late-night hostel study sessions. Sanitized ear cushions & hard case.",
                "condition": "Like New",
                "daily": 299,
                "weekly": 1599,
                "deposit": 1500,
                "college": "MET BKC Nashik",
                "campus": "Adgaon · MET BKC Nashik",
                "pickup": "Main Library lobby desk.",
                "featured": False,
                "status": "approved",
                "rating": 4.8,
                "rcount": 12,
                "rentals": 11,
                "views": 180,
                "imgs": ["/images/sony-headphones.png"],
                "specs": {"Battery Life": "30 Hours ANC", "Connectivity": "Bluetooth 5.2 + 3.5mm", "Case": "Hard Carrying Case"},
                "created_ago_hours": 2,
            },
            {
                "owner": rohan,
                "cat": "books",
                "title": "CLRS Algorithms 4th Ed.",
                "slug": "clrs-algorithms-4th-ed",
                "desc": "Clean hardcover copy of Introduction to Algorithms (4th Edition) plus companion Digital Design & Structural Analysis reference bundle.",
                "condition": "Good",
                "daily": 80,
                "weekly": 400,
                "deposit": 300,
                "college": "KBT College of Engineering, Nashik",
                "campus": "IT Block · KBTCOE Nashik",
                "pickup": "KBTCOE IT Building foyer.",
                "featured": False,
                "status": "approved",
                "rating": 4.9,
                "rcount": 19,
                "rentals": 22,
                "views": 215,
                "imgs": ["/images/clrs-algorithms.png"],
                "specs": {"Edition": "4th Hardcover", "Pages": "1312", "Markings": "None / Clean"},
                "created_ago_hours": 4,
            },
            {
                "owner": kavya,
                "cat": "electronics",
                "title": "Anker Nebula Mini Projector",
                "slug": "anker-nebula-mini-projector",
                "desc": "Portable 1080p smart projector with built-in battery and Dolby Audio speakers. Ideal for hostel movie nights or club pitch presentations.",
                "condition": "Like New",
                "daily": 499,
                "weekly": 2699,
                "deposit": 2000,
                "college": "KKWIEER Nashik",
                "campus": "Panchavati · KKWIEER Nashik",
                "pickup": "KKWIEER Hostel front reception.",
                "featured": False,
                "status": "approved",
                "rating": 4.7,
                "rcount": 9,
                "rentals": 10,
                "views": 165,
                "imgs": ["/images/nebula-projector.png"],
                "specs": {"Resolution": "1080p Full HD", "Brightness": "300 ANSI Lumens", "Battery": "2.5 Hours Playback"},
                "created_ago_hours": 6,
            },
            {
                "owner": priya,
                "cat": "furniture",
                "title": "Ergonomic Stand + LED Lamp",
                "slug": "ergonomic-stand-led-lamp",
                "desc": "Aluminum adjustable laptop riser paired with a warm-to-cool dimmable architect LED desk lamp for healthier desk posture.",
                "condition": "Like New",
                "daily": 150,
                "weekly": 750,
                "deposit": 500,
                "college": "Sandip University Nashik",
                "campus": "Trimbak Road · Sandip Univ Nashik",
                "pickup": "Sandip University S-Building courtyard bench.",
                "featured": False,
                "status": "approved",
                "rating": 4.9,
                "rcount": 11,
                "rentals": 9,
                "views": 140,
                "imgs": ["/images/desk-stand-lamp.png"],
                "specs": {"Material": "Anodized Aluminum", "Color Temp": "2700K - 6500K", "Fits": "11\" - 17\" Laptops"},
                "created_ago_hours": 24,
            },
            {
                "owner": ananya,
                "cat": "sports-equipment",
                "title": "Trek FX2 Commuter Bike",
                "slug": "trek-fx2-commuter-bike",
                "desc": "Lightweight matte teal hybrid commuter cycle with hydraulic disc brakes, rear rack, front/rear lights, and heavy-duty U-lock.",
                "condition": "Good",
                "daily": 350,
                "weekly": 1899,
                "deposit": 2500,
                "college": "KBT College of Engineering, Nashik",
                "campus": "Sports Ground · KBTCOE Nashik",
                "pickup": "KBTCOE Parking Stand #4.",
                "featured": False,
                "status": "approved",
                "rating": 4.8,
                "rcount": 14,
                "rentals": 13,
                "views": 265,
                "imgs": ["/images/commuter-bike.jpg"],
                "specs": {"Frame Size": "Medium (5'5\" - 5'9\")", "Gears": "18-Speed Shimano", "Lock Included": "Heavy-Duty U-Lock"},
                "created_ago_hours": 48,
            },
            {
                "owner": rohan,
                "cat": "gaming-accessories",
                "title": "DualSense Pro Controller + Dock",
                "slug": "dualsense-pro-controller-dock",
                "desc": "Wireless haptic controller with charging dock, low-latency USB-C cable, and PC/PS5 compatibility for hostel tournament nights.",
                "condition": "Like New",
                "daily": 249,
                "weekly": 1299,
                "deposit": 1200,
                "college": "GES R. H. Sapat COE, Nashik",
                "campus": "College Road · GES Nashik",
                "pickup": "GES Main Auditorium lobby.",
                "featured": False,
                "status": "approved",
                "rating": 4.9,
                "rcount": 8,
                "rentals": 7,
                "views": 132,
                "imgs": ["/images/gaming-controller.jpg"],
                "specs": {"Compatibility": "PS5 / PC / Mac", "Dock": "Dual Fast-Charge Dock", "Battery": "12 Hours"},
                "created_ago_hours": 18,
            },
            {
                "owner": ananya,
                "cat": "engineering-equipment",
                "title": "Oscilloscope & Logic Probe Kit",
                "slug": "oscilloscope-logic-probe-kit",
                "desc": "Pending admin review: Compact USB-C oscilloscope kit with dual probes, jumper leads, and protective carry case for ECE labs.",
                "condition": "Like New",
                "daily": 650,
                "weekly": 3499,
                "deposit": 3000,
                "college": "KKWIEER Nashik",
                "campus": "ENTC Block · KKWIEER Nashik",
                "pickup": "KKWIEER ENTC Lab Commons.",
                "featured": False,
                "status": "pending",
                "rating": 0.0,
                "rcount": 0,
                "rentals": 0,
                "views": 12,
                "imgs": ["/images/ti84-calculator.png"],
                "specs": {"Bandwidth": "100 MHz", "Channels": "2 Analog + 8 Digital"},
                "created_ago_hours": 3,
            },
        ]

        products = {}
        for spec in product_specs:
            p = Product(
                owner_id=spec["owner"].id,
                category_id=cats[spec["cat"]].id,
                title=spec["title"],
                slug=spec["slug"],
                description=spec["desc"],
                specifications=spec["specs"],
                condition=spec["condition"],
                daily_price=spec["daily"],
                weekly_price=spec["weekly"],
                security_deposit=spec["deposit"],
                college_name=spec["college"],
                campus_location=spec["campus"],
                pickup_instructions=spec["pickup"],
                is_available=True,
                is_featured=spec["featured"],
                approval_status=spec["status"],
                approved_by=admin_ys.id if spec["status"] == "approved" else None,
                approved_at=now - timedelta(hours=spec["created_ago_hours"]) if spec["status"] == "approved" else None,
                rating_avg=spec["rating"],
                rating_count=spec["rcount"],
                rentals_count=spec["rentals"],
                views_count=spec["views"],
                created_at=now - timedelta(hours=spec["created_ago_hours"]),
            )
            db.session.add(p)
            db.session.flush()
            for idx, img in enumerate(spec["imgs"]):
                db.session.add(ProductImage(product_id=p.id, image_url=img, is_primary=(idx == 0), sort_order=idx))
            products[spec["slug"]] = p

        # --- Bookings & Payments (INR) ---
        b1 = Booking(
            booking_code="RC-2026-9048",
            product_id=products["macbook-pro-14-m3-16gb"].id,
            renter_id=arjun.id,
            owner_id=ananya.id,
            start_date=date.today() - timedelta(days=10),
            end_date=date.today() - timedelta(days=7),
            duration_days=4,
            daily_rate=999.00,
            rental_subtotal=3996.00,
            service_fee=199.80,
            security_deposit=5000.00,
            total_amount=9195.80,
            status="completed",
            payment_status="paid",
            pickup_location="Gangapur Road · KBTCOE Nashik",
            renter_name=arjun.full_name,
            renter_email=arjun.email,
            renter_phone=arjun.phone,
        )
        b2 = Booking(
            booking_code="RC-2026-8912",
            product_id=products["ti-84-plus-ce-graphing-calc"].id,
            renter_id=arjun.id,
            owner_id=ananya.id,
            start_date=date.today() + timedelta(days=1),
            end_date=date.today() + timedelta(days=5),
            duration_days=5,
            daily_rate=120.00,
            rental_subtotal=600.00,
            service_fee=30.00,
            security_deposit=500.00,
            total_amount=1130.00,
            status="confirmed",
            payment_status="paid",
            pickup_location="Central Library · KBTCOE Nashik",
            renter_name=arjun.full_name,
            renter_email=arjun.email,
            renter_phone=arjun.phone,
        )
        b3 = Booking(
            booking_code="RC-2026-9104",
            product_id=products["sony-a7-iv-24-70mm-lens"].id,
            renter_id=ananya.id,
            owner_id=rohan.id,
            start_date=date.today() + timedelta(days=3),
            end_date=date.today() + timedelta(days=5),
            duration_days=3,
            daily_rate=1499.00,
            rental_subtotal=4497.00,
            service_fee=224.85,
            security_deposit=6000.00,
            total_amount=10721.85,
            status="pending",
            payment_status="unpaid",
            pickup_location="Computer Dept · KBTCOE Nashik",
            renter_name=ananya.full_name,
            renter_email=ananya.email,
            renter_phone=ananya.phone,
        )
        db.session.add_all([b1, b2, b3])
        db.session.flush()

        db.session.add(
            ProductAvailability(
                product_id=b2.product_id,
                start_date=b2.start_date,
                end_date=b2.end_date,
                reason="booked",
                booking_id=b2.id,
            )
        )

        db.session.add_all([
            Payment(
                booking_id=b1.id,
                user_id=arjun.id,
                gateway_order_id="rc_ord_seed_001",
                transaction_id="TXN-SEED9048AA",
                provider="demo_hmac",
                payment_method="upi",
                rental_amount=3996.00,
                deposit_amount=5000.00,
                service_fee=199.80,
                total_amount=9195.80,
                currency="INR",
                status="succeeded",
                is_simulated=True,
                signature_verified=True,
                paid_at=now - timedelta(days=11),
            ),
            Payment(
                booking_id=b2.id,
                user_id=arjun.id,
                gateway_order_id="rc_ord_seed_002",
                transaction_id="TXN-SEED8912BB",
                provider="demo_hmac",
                payment_method="card",
                rental_amount=600.00,
                deposit_amount=500.00,
                service_fee=30.00,
                total_amount=1130.00,
                currency="INR",
                status="succeeded",
                is_simulated=True,
                signature_verified=True,
                paid_at=now - timedelta(hours=14),
            ),
        ])

        # --- Review ---
        db.session.add(
            Review(
                booking_id=b1.id,
                product_id=b1.product_id,
                reviewer_id=arjun.id,
                reviewee_id=ananya.id,
                review_type="product",
                rating=5,
                comment="Super clean MacBook, charged at 100%, and Ananya was right on time at KBTCOE!",
            )
        )

        # --- Wishlist ---
        db.session.add(Wishlist(user_id=ananya.id, product_id=products["sony-a7-iv-24-70mm-lens"].id))
        db.session.add(Wishlist(user_id=arjun.id, product_id=products["macbook-pro-14-m3-16gb"].id))

        # --- Messages ---
        low, high = sorted([ananya.id, arjun.id])
        conv_key = f"u{low}-u{high}-p{products['macbook-pro-14-m3-16gb'].id}"
        db.session.add_all([
            Message(
                conversation_key=conv_key,
                sender_id=arjun.id,
                receiver_id=ananya.id,
                product_id=products["macbook-pro-14-m3-16gb"].id,
                body="Hey Ananya! Is the MacBook Pro still free for pickup around 11 AM near KBTCOE canteen?",
                is_read=True,
                created_at=now - timedelta(hours=2),
            ),
            Message(
                conversation_key=conv_key,
                sender_id=ananya.id,
                receiver_id=arjun.id,
                product_id=products["macbook-pro-14-m3-16gb"].id,
                body="Yes! I'll bring the 70W charger and padded sleeve. Meet at the KBTCOE reading hall?",
                is_read=False,
                created_at=now - timedelta(hours=1, minutes=20),
            ),
        ])

        # --- Notifications ---
        db.session.add_all([
            Notification(
                user_id=ananya.id,
                title="Booking Paid & Confirmed",
                message="Arjun Mehta completed payment for TI-84 Plus CE Graphing Calc (RC-2026-8912).",
                category="payment",
                link="/dashboard",
            ),
            Notification(
                user_id=ananya.id,
                title="New Review Received",
                message="Arjun Mehta left you a 5-star review on MacBook Pro 14\" M3.",
                category="review",
                link=f"/products/{products['macbook-pro-14-m3-16gb'].id}",
            ),
            Notification(
                user_id=arjun.id,
                title="Verification Under Review",
                message="Our campus team is reviewing your KKWIEER Nashik Student ID submission.",
                category="verification",
                link="/verification",
            ),
        ])

        # --- Complaint ---
        db.session.add(
            Complaint(
                reporter_id=arjun.id,
                product_id=products["anker-nebula-mini-projector"].id,
                complaint_type="listing",
                reason="Clarification on tripod mount",
                description="Listing mentions tabletop projection; please confirm if tripod mount screw is included.",
                status="open",
            )
        )

        # --- Admin Logs ---
        db.session.add_all([
            AdminLog(
                admin_id=admin_ys.id,
                action="Approved Student",
                target_type="student_verification",
                target_id=1,
                target_label="Ananya Sharma (KBT-240104)",
                details="Valid KBTCOE Nashik student ID card verified.",
                created_at=now - timedelta(hours=3),
            ),
            AdminLog(
                admin_id=admin.id,
                action="Published Product",
                target_type="product",
                target_id=products["sony-a7-iv-24-70mm-lens"].id,
                target_label="Sony A7 IV + 24-70mm Lens",
                details="Photos and specs checked.",
                created_at=now - timedelta(hours=4),
            ),
        ])

        db.session.commit()
        print("RentCircle database seeded successfully!")
        print("Demo accounts:")
        print("  Admin:   YS / YS28  (also admin@rentcircle.edu / Admin@12345)")
        print("  Student: ananya.sharma@kbtcoe.org / Student@12345  (Verified Owner)")
        print("  Student: arjun.mehta@kkwagh.edu.in / Student@12345  (Pending Verification Renter)")


if __name__ == "__main__":
    seed()
