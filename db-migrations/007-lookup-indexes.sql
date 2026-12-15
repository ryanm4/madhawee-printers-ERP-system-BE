-- Indexes on the columns pages look records up by (a job's materials, an order's items, a GRN's lines...).
-- Without them MySQL reads the whole table on every lookup, which gets slower as data grows.
-- Adds no data and changes none. Safe to run more than once: an index is added only when the table and
-- column exist and nothing already indexes that column first.

SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'job_materials' AND COLUMN_NAME = 'job_id') = 1
  AND (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'job_materials' AND COLUMN_NAME = 'job_id' AND SEQ_IN_INDEX = 1) = 0,
  'ALTER TABLE `job_materials` ADD INDEX `idx_job_materials_job_id` (`job_id`)',
  'DO 0'));
PREPARE add_index FROM @sql;
EXECUTE add_index;
DEALLOCATE PREPARE add_index;

SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'job_ink_data' AND COLUMN_NAME = 'job_id') = 1
  AND (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'job_ink_data' AND COLUMN_NAME = 'job_id' AND SEQ_IN_INDEX = 1) = 0,
  'ALTER TABLE `job_ink_data` ADD INDEX `idx_job_ink_data_job_id` (`job_id`)',
  'DO 0'));
PREPARE add_index FROM @sql;
EXECUTE add_index;
DEALLOCATE PREPARE add_index;

SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'paper_coating_data' AND COLUMN_NAME = 'job_id') = 1
  AND (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'paper_coating_data' AND COLUMN_NAME = 'job_id' AND SEQ_IN_INDEX = 1) = 0,
  'ALTER TABLE `paper_coating_data` ADD INDEX `idx_paper_coating_data_job_id` (`job_id`)',
  'DO 0'));
PREPARE add_index FROM @sql;
EXECUTE add_index;
DEALLOCATE PREPARE add_index;

SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'jobs' AND COLUMN_NAME = 'po_id') = 1
  AND (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'jobs' AND COLUMN_NAME = 'po_id' AND SEQ_IN_INDEX = 1) = 0,
  'ALTER TABLE `jobs` ADD INDEX `idx_jobs_po_id` (`po_id`)',
  'DO 0'));
PREPARE add_index FROM @sql;
EXECUTE add_index;
DEALLOCATE PREPARE add_index;

SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dispatch' AND COLUMN_NAME = 'job_id') = 1
  AND (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'dispatch' AND COLUMN_NAME = 'job_id' AND SEQ_IN_INDEX = 1) = 0,
  'ALTER TABLE `dispatch` ADD INDEX `idx_dispatch_job_id` (`job_id`)',
  'DO 0'));
PREPARE add_index FROM @sql;
EXECUTE add_index;
DEALLOCATE PREPARE add_index;

SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'po_items_details' AND COLUMN_NAME = 'po_id') = 1
  AND (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'po_items_details' AND COLUMN_NAME = 'po_id' AND SEQ_IN_INDEX = 1) = 0,
  'ALTER TABLE `po_items_details` ADD INDEX `idx_po_items_details_po_id` (`po_id`)',
  'DO 0'));
PREPARE add_index FROM @sql;
EXECUTE add_index;
DEALLOCATE PREPARE add_index;

SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'purchase_orders' AND COLUMN_NAME = 'quote_id') = 1
  AND (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'purchase_orders' AND COLUMN_NAME = 'quote_id' AND SEQ_IN_INDEX = 1) = 0,
  'ALTER TABLE `purchase_orders` ADD INDEX `idx_purchase_orders_quote_id` (`quote_id`)',
  'DO 0'));
PREPARE add_index FROM @sql;
EXECUTE add_index;
DEALLOCATE PREPARE add_index;

SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'quote_items' AND COLUMN_NAME = 'quote_id') = 1
  AND (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'quote_items' AND COLUMN_NAME = 'quote_id' AND SEQ_IN_INDEX = 1) = 0,
  'ALTER TABLE `quote_items` ADD INDEX `idx_quote_items_quote_id` (`quote_id`)',
  'DO 0'));
PREPARE add_index FROM @sql;
EXECUTE add_index;
DEALLOCATE PREPARE add_index;

SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'grn_items' AND COLUMN_NAME = 'grn_no') = 1
  AND (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'grn_items' AND COLUMN_NAME = 'grn_no' AND SEQ_IN_INDEX = 1) = 0,
  'ALTER TABLE `grn_items` ADD INDEX `idx_grn_items_grn_no` (`grn_no`)',
  'DO 0'));
PREPARE add_index FROM @sql;
EXECUTE add_index;
DEALLOCATE PREPARE add_index;

SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'issue_note-items' AND COLUMN_NAME = 'issue_note_id') = 1
  AND (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'issue_note-items' AND COLUMN_NAME = 'issue_note_id' AND SEQ_IN_INDEX = 1) = 0,
  'ALTER TABLE `issue_note-items` ADD INDEX `idx_issue_note_items_issue_note_id` (`issue_note_id`)',
  'DO 0'));
PREPARE add_index FROM @sql;
EXECUTE add_index;
DEALLOCATE PREPARE add_index;

SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'refresh_tokens' AND COLUMN_NAME = 'token') = 1
  AND (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'refresh_tokens' AND COLUMN_NAME = 'token' AND SEQ_IN_INDEX = 1) = 0,
  'ALTER TABLE `refresh_tokens` ADD INDEX `idx_refresh_tokens_token` (`token`(64))',
  'DO 0'));
PREPARE add_index FROM @sql;
EXECUTE add_index;
DEALLOCATE PREPARE add_index;

SET @sql = (SELECT IF(
  (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'name') = 1
  AND (SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users' AND COLUMN_NAME = 'name' AND SEQ_IN_INDEX = 1) = 0,
  'ALTER TABLE `users` ADD INDEX `idx_users_name` (`name`(50))',
  'DO 0'));
PREPARE add_index FROM @sql;
EXECUTE add_index;
DEALLOCATE PREPARE add_index;
