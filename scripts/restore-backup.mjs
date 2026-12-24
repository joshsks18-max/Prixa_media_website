/**
 * Turns a backup file into SQL for a new, empty Supabase project. See docs/BACKUPS.md.
 *   node scripts/restore-backup.mjs backup.json > restore.sql
 * Both files hold customer details: keep them private and delete them afterwards.
 */
import { readFileSync } from "node:fs";
import { restoreSql } from "../supabase/functions/backup/backup-sql.mjs";

const file = process.argv[2];
if (!file) {
  console.error("Usage: node scripts/restore-backup.mjs backup.json > restore.sql");
  process.exit(1);
}
process.stdout.write(restoreSql(readFileSync(file, "utf8").trim()));
