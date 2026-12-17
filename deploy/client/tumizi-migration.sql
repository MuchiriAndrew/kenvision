-- Apply only this additive migration to the restored client database.
-- Do not replay the initial CREATE TABLE migration over an existing schema.
BEGIN;
ALTER TABLE applications ADD COLUMN IF NOT EXISTS tumizi jsonb;
INSERT INTO payload_migrations (name,batch,created_at,updated_at)
SELECT '20261217_kenvision_tumizi', GREATEST(COALESCE(MAX(batch),0),0)+1, NOW(), NOW()
FROM payload_migrations
HAVING NOT EXISTS (SELECT 1 FROM payload_migrations WHERE name='20261217_kenvision_tumizi');
COMMIT;
