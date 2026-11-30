\set ON_ERROR_STOP on
BEGIN;
CREATE ROLE primax_inspector LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA public TO primax_inspector;
GRANT SELECT ON TABLE public."Station", public."Pump" TO primax_inspector;
ALTER ROLE primax_inspector SET default_transaction_read_only = on;
COMMIT;
