-- One database per microservice (database-per-service).
-- Runs once on first container start (empty volume).
CREATE DATABASE auth_db;
CREATE DATABASE users_db;
CREATE DATABASE catalog_db;
CREATE DATABASE orders_db;
CREATE DATABASE payments_db;
CREATE DATABASE reviews_db;
CREATE DATABASE subscriptions_db;

-- Default 'clior' database is used by no service (kept for ad-hoc).