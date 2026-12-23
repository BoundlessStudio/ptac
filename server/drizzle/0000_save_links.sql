CREATE TABLE save_links (
  id TEXT PRIMARY KEY NOT NULL,
  verifier TEXT NOT NULL,
  payload TEXT NOT NULL,
  expires INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 6
);
--> statement-breakpoint
CREATE INDEX save_link_expiry ON save_links (expires);
--> statement-breakpoint
CREATE TABLE save_link_uploads (
  client TEXT PRIMARY KEY NOT NULL,
  expires INTEGER NOT NULL,
  uploads INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX save_upload_expiry ON save_link_uploads (expires);
