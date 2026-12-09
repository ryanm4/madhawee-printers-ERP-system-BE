-- Editable roles (Settings → Roles). A row with a built-in key (e.g. STORE_KEEPER) replaces that role's
-- standard permissions; deleting it resets the role. Rows keyed CUSTOM_... are roles the company made.
-- users.user_role holds the role_key. permissions is a JSON array of "module.action" strings.
-- Safe to run more than once.

CREATE TABLE IF NOT EXISTS `roles` (
  `role_key` VARCHAR(45) NOT NULL,
  `name` VARCHAR(60) NOT NULL,
  `description` VARCHAR(300) NULL,
  `permissions` TEXT NOT NULL,
  `created_on` DATETIME NULL,
  `updated_on` DATETIME NULL,
  PRIMARY KEY (`role_key`)
);
