import { type MigrateUpArgs, type MigrateDownArgs, sql } from '@payloadcms/db-postgres';
import { countNovelWords } from '../lib/word-count';

/** 新增字数列，并按与保存钩子相同的规则回填已有章节及其版本。 */
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "chapters" ADD COLUMN "word_count" numeric;
    ALTER TABLE "_chapters_v" ADD COLUMN "version_word_count" numeric;
  `);
  const chapters = await db.execute(sql`SELECT "id", "markdown" FROM "chapters"`);
  for (const row of chapters.rows) {
    if (typeof row.markdown !== 'string') continue;
    await db.execute(
      sql`UPDATE "chapters" SET "word_count" = ${countNovelWords(row.markdown)} WHERE "id" = ${row.id}`,
    );
  }
  const versions = await db.execute(
    sql`SELECT "id", "version_markdown" FROM "_chapters_v" WHERE "version_markdown" IS NOT NULL`,
  );
  for (const row of versions.rows) {
    if (typeof row.version_markdown !== 'string') continue;
    await db.execute(
      sql`UPDATE "_chapters_v" SET "version_word_count" = ${countNovelWords(row.version_markdown)} WHERE "id" = ${row.id}`,
    );
  }
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "chapters" DROP COLUMN "word_count";
    ALTER TABLE "_chapters_v" DROP COLUMN "version_word_count";
  `);
}
