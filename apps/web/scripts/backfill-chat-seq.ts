import { neon } from '@neondatabase/serverless';

/**
 * One-off, safe to run again: numbers the messages that existed before change numbers were introduced,
 * in the order they last changed, and sets each band's counter to its highest number.
 * Run it after the migration and before the new API goes live.
 */
async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set.');
  const sql = neon(url);

  const numbered = await sql`
    with todo as (select distinct band_id from messages where seq = 0),
    ranked as (
      select m.id, row_number() over (partition by m.band_id order by m.updated_at, m.id) as rn
      from messages m
      where m.band_id in (select band_id from todo)
    )
    update messages m set seq = r.rn from ranked r where m.id = r.id
    returning m.id
  `;
  await sql`
    update bands b set chat_seq = greatest(b.chat_seq, coalesce((select max(m.seq) from messages m where m.band_id = b.id), 0))
  `;
  console.log(`Numbered ${numbered.length} messages.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
