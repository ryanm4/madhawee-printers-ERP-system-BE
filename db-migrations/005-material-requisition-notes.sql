-- Material Requisition Notes (MRN): a request for stock items. Stock is not touched here; it drops when the
-- store issues the MRN through an Issue Note, which marks the MRN ISSUED and records issue_note_id.
-- Safe to run more than once: tables are created only if missing and the number format is only seeded once.

CREATE TABLE IF NOT EXISTS `material_requisition_notes` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `mrn_no` VARCHAR(60) NOT NULL,
  `mrn_date` DATE NOT NULL,
  `remarks` TEXT NULL,
  `status` VARCHAR(20) NOT NULL DEFAULT 'PENDING',
  `issue_note_id` INT NULL,
  `created_by` VARCHAR(255) NULL,
  `created_on` DATETIME NULL,
  `updated_by` VARCHAR(255) NULL,
  `updated_on` DATETIME NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_mrn_no` (`mrn_no`),
  KEY `idx_mrn_issue_note` (`issue_note_id`)
);

CREATE TABLE IF NOT EXISTS `material_requisition_items` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `mrn_id` INT NOT NULL,
  `item_id` INT NOT NULL,
  `item_name` VARCHAR(255) NULL,
  `quantity` DECIMAL(15,2) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_mrn_items_mrn` (`mrn_id`)
);

-- Editable in Settings > Document numbering, like the job number formats
INSERT IGNORE INTO `document_number_formats` (`doc_type`, `label`, `template`, `sort_order`) VALUES
  ('MRN', 'Material requisition notes', 'MRN/####/YY', 10);
