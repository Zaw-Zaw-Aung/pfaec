ALTER TYPE "UserRole" RENAME TO "UserRole_old";

CREATE TYPE "UserRole" AS ENUM ('user', 'super_admin', 'manager', 'editor', 'staff');

ALTER TABLE "user" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "user"
  ALTER COLUMN "role" TYPE "UserRole"
  USING (
    CASE "role"::text
      WHEN 'admin' THEN 'super_admin'
      ELSE "role"::text
    END
  )::"UserRole";
ALTER TABLE "user" ALTER COLUMN "role" SET DEFAULT 'user';

DROP TYPE "UserRole_old";

ALTER TABLE "admin_audit_logs"
  ADD COLUMN "adminEmail" VARCHAR(320);

UPDATE "admin_audit_logs" AS audit
SET "adminEmail" = admin.email
FROM "user" AS admin
WHERE audit."adminUserId" = admin.id;

ALTER TABLE "admin_audit_logs"
  ALTER COLUMN "adminEmail" SET NOT NULL;

ALTER TABLE "admin_audit_logs"
  DROP CONSTRAINT "admin_audit_logs_adminUserId_fkey";

ALTER TABLE "admin_audit_logs"
  ALTER COLUMN "adminUserId" DROP NOT NULL;

ALTER TABLE "admin_audit_logs"
  ADD CONSTRAINT "admin_audit_logs_adminUserId_fkey"
  FOREIGN KEY ("adminUserId") REFERENCES "user"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
