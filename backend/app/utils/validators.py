from marshmallow import Schema, fields, validate, validates_schema, ValidationError


class RegisterSchema(Schema):
    full_name = fields.String(required=True, validate=validate.Length(min=2, max=120))
    email = fields.Email(required=True, validate=validate.Length(max=190))
    phone = fields.String(required=False, allow_none=True, validate=validate.Length(max=30))
    college_name = fields.String(required=True, validate=validate.Length(min=2, max=150))
    campus_location = fields.String(required=False, allow_none=True, validate=validate.Length(max=150))
    student_id = fields.String(required=False, allow_none=True, validate=validate.Length(max=64))
    password = fields.String(required=True, validate=validate.Length(min=8, max=128))
    role = fields.String(
        load_default="owner",
        validate=validate.OneOf(["customer", "owner"]),
    )


class LoginSchema(Schema):
    email = fields.String(required=True, validate=validate.Length(min=2, max=190))
    password = fields.String(required=True, validate=validate.Length(min=1, max=128))
    remember_me = fields.Boolean(load_default=False)


class ForgotPasswordSchema(Schema):
    email = fields.Email(required=True)


class ResetPasswordSchema(Schema):
    token = fields.String(required=True, validate=validate.Length(min=10, max=256))
    new_password = fields.String(required=True, validate=validate.Length(min=8, max=128))


class UpdateProfileSchema(Schema):
    full_name = fields.String(validate=validate.Length(min=2, max=120))
    phone = fields.String(allow_none=True, validate=validate.Length(max=30))
    college_name = fields.String(validate=validate.Length(min=2, max=150))
    campus_location = fields.String(validate=validate.Length(min=2, max=150))
    student_id = fields.String(allow_none=True, validate=validate.Length(max=64))
    bio = fields.String(allow_none=True, validate=validate.Length(max=600))


class ProductCreateSchema(Schema):
    title = fields.String(required=True, validate=validate.Length(min=3, max=160))
    category_id = fields.Integer(required=True)
    description = fields.String(required=True, validate=validate.Length(min=10, max=3000))
    condition = fields.String(
        load_default="Like New",
        validate=validate.OneOf(["New", "Like New", "Good", "Fair"]),
    )
    hourly_price = fields.Float(allow_none=True, validate=validate.Range(min=0, max=10000))
    daily_price = fields.Float(required=True, validate=validate.Range(min=0.5, max=10000))
    weekly_price = fields.Float(allow_none=True, validate=validate.Range(min=0, max=50000))
    security_deposit = fields.Float(load_default=0.0, validate=validate.Range(min=0, max=50000))
    college_name = fields.String(required=True, validate=validate.Length(min=2, max=150))
    campus_location = fields.String(required=True, validate=validate.Length(min=2, max=150))
    pickup_instructions = fields.String(allow_none=True, validate=validate.Length(max=1000))
    specifications = fields.Dict(allow_none=True)
    available_from = fields.Date(allow_none=True)
    available_to = fields.Date(allow_none=True)
    submit_for_approval = fields.Boolean(load_default=True)
    image_urls = fields.List(fields.String(validate=validate.Length(max=500)), load_default=[])

    @validates_schema
    def check_dates(self, data, **kwargs):
        if data.get("available_from") and data.get("available_to"):
            if data["available_to"] < data["available_from"]:
                raise ValidationError("available_to must be on or after available_from.")


class BookingCreateSchema(Schema):
    product_id = fields.Integer(required=True)
    start_date = fields.Date(required=True)
    end_date = fields.Date(required=True)
    renter_name = fields.String(required=True, validate=validate.Length(min=2, max=120))
    renter_email = fields.Email(required=True)
    renter_phone = fields.String(allow_none=True, validate=validate.Length(max=30))
    pickup_location = fields.String(allow_none=True, validate=validate.Length(max=200))
    notes = fields.String(allow_none=True, validate=validate.Length(max=1000))

    @validates_schema
    def check_dates(self, data, **kwargs):
        if data["end_date"] < data["start_date"]:
            raise ValidationError("End date must be on or after start date.")


class ExtensionRequestSchema(Schema):
    new_end_date = fields.Date(required=True)


class PaymentCreateOrderSchema(Schema):
    booking_id = fields.Integer(required=True)
    payment_method = fields.String(
        load_default="upi",
        validate=validate.OneOf(["upi", "card", "other"]),
    )


class PaymentVerifySchema(Schema):
    gateway_order_id = fields.String(required=True)
    transaction_id = fields.String(required=True)
    signature = fields.String(required=True)
    simulate_failure = fields.Boolean(load_default=False)


class ReviewCreateSchema(Schema):
    booking_id = fields.Integer(required=True)
    rating = fields.Integer(required=True, validate=validate.Range(min=1, max=5))
    comment = fields.String(allow_none=True, validate=validate.Length(max=1500))
    review_type = fields.String(
        load_default="product",
        validate=validate.OneOf(["product", "owner", "renter"]),
    )


class ComplaintCreateSchema(Schema):
    product_id = fields.Integer(allow_none=True)
    booking_id = fields.Integer(allow_none=True)
    reported_user_id = fields.Integer(allow_none=True)
    complaint_type = fields.String(
        load_default="listing",
        validate=validate.OneOf(["listing", "dispute", "user"]),
    )
    reason = fields.String(required=True, validate=validate.Length(min=3, max=150))
    description = fields.String(required=True, validate=validate.Length(min=10, max=2000))


class MessageCreateSchema(Schema):
    receiver_id = fields.Integer(required=True)
    product_id = fields.Integer(allow_none=True)
    body = fields.String(required=True, validate=validate.Length(min=1, max=2000))


class CategorySchema(Schema):
    name = fields.String(required=True, validate=validate.Length(min=2, max=80))
    slug = fields.String(required=False, validate=validate.Length(min=2, max=80))
    icon = fields.String(load_default="Box", validate=validate.Length(max=50))
    description = fields.String(allow_none=True, validate=validate.Length(max=255))
    is_active = fields.Boolean(load_default=True)
    sort_order = fields.Integer(load_default=0)
