-- ===== migration.sql (phương án 2, an toàn) =====
BEGIN;

-- 1) Tạo enum nếu chưa có (an toàn khi chạy nhiều lần / shadow db trống)
DO $$ BEGIN
  CREATE TYPE "RoleOfSystem" AS ENUM ('ADMIN','USER');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- 2) Thêm cột enum mới (cho phép NULL tạm thời để backfill)
ALTER TABLE "SystemRole"
ADD COLUMN "role_name_new" "RoleOfSystem";

-- 3) Backfill dữ liệu từ cột cũ -> cột mới
UPDATE "SystemRole"
SET "role_name_new" = CASE
  WHEN upper("role_name") = 'ADMIN' THEN 'ADMIN'::"RoleOfSystem"
  WHEN upper("role_name") = 'USER'  THEN 'USER'::"RoleOfSystem"
  ELSE 'USER'::"RoleOfSystem"
END;

-- 4) Đặt DEFAULT trước (tách riêng 1 lệnh cho “chắc cú”)
ALTER TABLE "SystemRole"
  ALTER COLUMN "role_name_new" SET DEFAULT 'USER';

-- 5) Rồi mới SET NOT NULL (tách riêng để tránh lỗi parser)
ALTER TABLE "SystemRole"
  ALTER COLUMN "role_name_new" SET NOT NULL;

-- 6) Thay thế cột: drop cũ, rename cột mới
ALTER TABLE "SystemRole" DROP COLUMN "role_name";
ALTER TABLE "SystemRole" RENAME COLUMN "role_name_new" TO "role_name";

COMMIT;
-- ===== hết =====
