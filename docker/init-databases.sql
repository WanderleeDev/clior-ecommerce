-- Creates one database per microservice (single Postgres instance).
CREATE DATABASE auth_db;
CREATE DATABASE users_db;
CREATE DATABASE catalog_db;
CREATE DATABASE orders_db;
CREATE DATABASE payments_db;
CREATE DATABASE subscriptions_db;
CREATE DATABASE reviews_db;
-- notification-service has no database.
