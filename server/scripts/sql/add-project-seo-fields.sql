-- Add editable SEO metadata for portfolio projects.
ALTER TABLE `Projects`
  ADD COLUMN `seo_title` VARCHAR(255) NULL AFTER `description`,
  ADD COLUMN `seo_description` VARCHAR(500) NULL AFTER `seo_title`,
  ADD COLUMN `og_image` TEXT NULL AFTER `seo_description`,
  ADD COLUMN `canonical_url` VARCHAR(500) NULL AFTER `og_image`;
