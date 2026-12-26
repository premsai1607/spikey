-- Neither is built yet. Add the line back in the admin panel once it is.
UPDATE "plans" SET "features" = array_remove("features", 'Team seats and API') WHERE "id" = 'business';
INSERT INTO "audit_logs" ("action", "detail") VALUES ('Changed business plan', 'features: removed Team seats and API');
