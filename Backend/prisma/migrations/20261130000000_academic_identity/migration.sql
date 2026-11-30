-- Fictional academic fixtures. No names or records from any identity provider.
CREATE TABLE "AcademicIdentity" (
  "dni" varchar(8) PRIMARY KEY CHECK ("dni" ~ '^[0-9]{8}$'),
  "birthDate" date NOT NULL
);
INSERT INTO "AcademicIdentity" ("dni", "birthDate") VALUES
  ('00000001', DATE '1990-06-15'),
  ('00000002', DATE '2000-09-21'),
  ('00000003', DATE '2020-03-10');
