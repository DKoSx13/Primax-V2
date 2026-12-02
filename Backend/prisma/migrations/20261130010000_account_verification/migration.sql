CREATE TABLE "AccountVerification" (
  "userId" uuid PRIMARY KEY REFERENCES "User"("id") ON DELETE CASCADE,
  "challenge" uuid NOT NULL,
  "provider" text NOT NULL,
  "handle" text,
  "issuedAt" timestamptz(3) NOT NULL,
  "windowStart" timestamptz(3) NOT NULL,
  "sends" integer NOT NULL,
  "attempts" integer NOT NULL DEFAULT 0,
  "verifiedAt" timestamptz(3)
);
