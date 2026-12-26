-- Neither add-on does anything yet. Put them back on sale in the admin panel once they are built.
UPDATE "add_ons" SET "active" = false WHERE "id" IN ('report', 'realtime');
UPDATE "plans" SET "features" = array_remove("features", 'Real-time monitoring') WHERE "id" = 'business';
INSERT INTO "audit_logs" ("action", "detail") VALUES
  ('Changed add-on report', 'active: true to false'),
  ('Changed add-on realtime', 'active: true to false'),
  ('Changed business plan', 'features: removed Real-time monitoring');
