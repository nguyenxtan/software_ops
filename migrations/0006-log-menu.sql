ALTER TABLE remark_errors ADD COLUMN menu TEXT NOT NULL DEFAULT 'remark';
CREATE INDEX log_menu_history ON remark_errors(menu,id DESC);
