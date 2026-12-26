-- Nothing runs on a schedule or sends email yet. Add these lines back in the admin panel once it does.
UPDATE "plans" SET "features" = array_remove("features", 'Weekly reports and alerts') WHERE "id" = 'pro';
UPDATE "plans" SET "features" = array_remove("features", 'Monthly summary') WHERE "id" = 'free';
INSERT INTO "audit_logs" ("action", "detail") VALUES
  ('Changed pro plan', 'features: removed Weekly reports and alerts'),
  ('Changed free plan', 'features: removed Monthly summary');
