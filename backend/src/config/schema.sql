CREATE TABLE IF NOT EXISTS organizations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  slug VARCHAR(160) NOT NULL UNIQUE,
  email VARCHAR(190) NOT NULL UNIQUE,
  phone VARCHAR(30) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  logo_url VARCHAR(500) NULL,
  description TEXT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  organization_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  slug VARCHAR(220) NOT NULL UNIQUE,
  description TEXT NOT NULL,
  category VARCHAR(80) NOT NULL,
  event_mode ENUM('online', 'offline') NOT NULL DEFAULT 'offline',
  event_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  venue_name VARCHAR(255) NULL,
  venue_address TEXT NULL,
  online_link VARCHAR(500) NULL,
  organizer_name VARCHAR(150) NOT NULL,
  contact_email VARCHAR(190) NOT NULL,
  contact_phone VARCHAR(30) NOT NULL,
  banner_url VARCHAR(500) NULL,
  logo_url VARCHAR(500) NULL,
  gallery_images JSON NULL,
  promo_video_url VARCHAR(500) NULL,
  max_capacity INT NOT NULL DEFAULT 100,
  registration_start DATETIME NULL,
  registration_end DATETIME NULL,
  status ENUM('draft', 'published', 'closed', 'cancelled', 'taken_down') NOT NULL DEFAULT 'draft',
  takedown_reason VARCHAR(500) NULL,
  reports_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_events_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  INDEX idx_events_org_status (organization_id, status),
  INDEX idx_events_date (event_date)
);

CREATE TABLE IF NOT EXISTS event_landing_pages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL UNIQUE,
  template_id ENUM('modern', 'editorial', 'minimal') NOT NULL DEFAULT 'modern',
  headline VARCHAR(255) NULL,
  subheadline VARCHAR(500) NULL,
  highlights JSON NULL,
  theme_config JSON NOT NULL,
  sections JSON NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_landing_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS event_form_fields (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  field_key VARCHAR(80) NOT NULL,
  label VARCHAR(150) NOT NULL,
  field_type ENUM('short_text', 'long_text', 'email', 'phone', 'number', 'dropdown', 'radio', 'checkbox', 'date', 'file') NOT NULL,
  placeholder VARCHAR(200) NULL,
  is_required TINYINT(1) NOT NULL DEFAULT 0,
  options JSON NULL,
  validation_rules JSON NULL,
  sort_order INT NOT NULL DEFAULT 0,
  CONSTRAINT fk_form_fields_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  UNIQUE KEY uq_event_field_key (event_id, field_key),
  INDEX idx_form_fields_order (event_id, sort_order)
);

CREATE TABLE IF NOT EXISTS ticket_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(300) NULL,
  quantity INT NOT NULL,
  sold_count INT NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_ticket_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  INDEX idx_ticket_event (event_id)
);

CREATE TABLE IF NOT EXISTS registrations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  registration_code VARCHAR(40) NOT NULL UNIQUE,
  event_id INT NOT NULL,
  ticket_category_id INT NOT NULL,
  participant_name VARCHAR(150) NOT NULL,
  participant_email VARCHAR(190) NOT NULL,
  participant_phone VARCHAR(30) NULL,
  form_responses JSON NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reg_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  CONSTRAINT fk_reg_ticket FOREIGN KEY (ticket_category_id) REFERENCES ticket_categories(id),
  INDEX idx_reg_event_created (event_id, created_at),
  INDEX idx_reg_ticket (ticket_category_id)
);

CREATE TABLE IF NOT EXISTS event_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  reason VARCHAR(500) NOT NULL,
  reporter_email VARCHAR(190) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_report_event FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);
