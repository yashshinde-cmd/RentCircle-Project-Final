-- RentCircle MySQL Database Setup Script (utf8mb4, InnoDB)
-- Run in MySQL Workbench or mysql CLI:
--   SOURCE mysql_schema.sql;

CREATE DATABASE IF NOT EXISTS rentcircle
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE rentcircle;

-- Note: After setting DATABASE_URL in backend/.env to:
--   mysql+pymysql://root:YOUR_PASSWORD@localhost:3306/rentcircle?charset=utf8mb4
-- Run:
--   flask --app run.py db init   (first time only)
--   flask --app run.py db migrate -m "Initial schema"
--   flask --app run.py db upgrade
--   python seed.py
-- SQLAlchemy creates all 18 normalized InnoDB tables with foreign keys,
-- unique constraints, and indexes automatically:
--   users, student_verifications, refresh_tokens, password_reset_tokens,
--   categories, products, product_images, product_availability, wishlists,
--   saved_searches, bookings, payments, refunds, reviews, complaints,
--   notifications, messages, admin_logs.
