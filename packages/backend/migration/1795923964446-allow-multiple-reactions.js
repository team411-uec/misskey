/*
 * SPDX-FileCopyrightText: syuilo and misskey-project
 * SPDX-License-Identifier: AGPL-3.0-only
 */

const isConcurrentIndexMigrationEnabled = process.env.MISSKEY_MIGRATION_CREATE_INDEX_CONCURRENTLY === '1';

export class AllowMultipleReactions1795923964446 {
	name = 'AllowMultipleReactions1795923964446';
	transaction = isConcurrentIndexMigrationEnabled ? false : undefined;

	async up(queryRunner) {
		if (isConcurrentIndexMigrationEnabled) {
			const hasValidIndex = await queryRunner.query(`SELECT indisvalid FROM pg_index INNER JOIN pg_class ON pg_index.indexrelid = pg_class.oid WHERE pg_class.relname = 'IDX_a7751b74317122d11575bff31c'`);
			if (hasValidIndex.length === 0 || hasValidIndex[0].indisvalid !== true) {
				await queryRunner.query(`DROP INDEX IF EXISTS "IDX_a7751b74317122d11575bff31c"`);
				await queryRunner.query(`CREATE UNIQUE INDEX CONCURRENTLY "IDX_a7751b74317122d11575bff31c" ON "note_reaction" ("userId", "noteId", "reaction")`);
			}
		} else {
			await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_a7751b74317122d11575bff31c" ON "note_reaction" ("userId", "noteId", "reaction")`);
		}

		await queryRunner.query(`DROP INDEX IF EXISTS "IDX_ad0c221b25672daf2df320a817"`);
	}

	async down(queryRunner) {
		const mayConcurrently = isConcurrentIndexMigrationEnabled ? 'CONCURRENTLY' : '';

		// keep only the oldest reaction per (userId, noteId) to restore the unique constraint
		// NOTE: note.reactions / reactionAndUserPairCache are not adjusted
		await queryRunner.query(`DELETE FROM "note_reaction" AS "a" USING "note_reaction" AS "b" WHERE "a"."userId" = "b"."userId" AND "a"."noteId" = "b"."noteId" AND "a"."id" > "b"."id"`);
		await queryRunner.query(`CREATE UNIQUE INDEX ${mayConcurrently} "IDX_ad0c221b25672daf2df320a817" ON "note_reaction" ("userId", "noteId")`);
		await queryRunner.query(`DROP INDEX IF EXISTS "IDX_a7751b74317122d11575bff31c"`);
	}
}
