import { getDatabase } from '../db.js';
import type { PackSummary } from '../../types/index.js';

export class PackRepository {
  private db = getDatabase();

  /** Last opened first */
  public getByUserId(userId: number): PackSummary[] {
    const stmt = this.db.prepare(`
      SELECT name, title FROM saved_packs
      WHERE user_id = ?
      ORDER BY used_at DESC, rowid DESC
    `);
    const rows = stmt.all(userId) as unknown as PackSummary[];
    return rows.map(({ name, title }) => ({ name, title }));
  }

  public save(userId: number, pack: PackSummary): void {
    const stmt = this.db.prepare(`
      INSERT INTO saved_packs (user_id, name, title)
      VALUES (?, ?, ?)
      ON CONFLICT (user_id, name) DO UPDATE SET title = excluded.title, used_at = CURRENT_TIMESTAMP
    `);
    stmt.run(userId, pack.name, pack.title);
  }
}
