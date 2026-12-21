-- Recovery must prove knowledge of the Recovery Key (see reset-password route).
-- Nullable: accounts created before this migration have no verifier and can't
-- use recovery until they re-enrol. Recovery fails closed for them.
ALTER TABLE "public"."User" ADD COLUMN "recoveryAuthHash" TEXT;
