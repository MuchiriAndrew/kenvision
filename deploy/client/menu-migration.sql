-- Additive migration for shared desktop, mobile and footer navigation.
ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS menu_configuration jsonb;
