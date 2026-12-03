import { randomUUID } from "crypto";
import { getPostgresPool } from "./pool";

export interface HealthSnapshot {
 overall: number; status: string; outboxScore: number; pushScore: number;
 receiptsScore: number; redisScore: number; outboxBacklog: number;
 recentDeadLetters: number; recoveriesRun: number; escalations: number;
 secondsSinceLastSuccess: number | null; createdAt: Date;
}

export async function recordHealthSnapshot(snapshot: HealthSnapshot): Promise<void> {
 const pool = getPostgresPool();
 await pool.query(`INSERT INTO notification_health_snapshots
 (id,overall,status,outbox_score,push_score,receipts_score,redis_score,outbox_backlog,
 recent_dead_letters,recoveries_run,escalations,seconds_since_last_success,created_at)
 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
 [randomUUID(),snapshot.overall,snapshot.status,snapshot.outboxScore,snapshot.pushScore,
 snapshot.receiptsScore,snapshot.redisScore,snapshot.outboxBacklog,snapshot.recentDeadLetters,
 snapshot.recoveriesRun,snapshot.escalations,snapshot.secondsSinceLastSuccess,snapshot.createdAt]);
 await pool.query("DELETE FROM notification_health_snapshots WHERE created_at < now() - interval '7 days'");
}

export async function readHealthSnapshots(since: Date): Promise<HealthSnapshot[]> {
 const result = await getPostgresPool().query<HealthSnapshot>(`SELECT overall,status,
 outbox_score AS "outboxScore",push_score AS "pushScore",receipts_score AS "receiptsScore",
 redis_score AS "redisScore",outbox_backlog AS "outboxBacklog",recent_dead_letters AS "recentDeadLetters",
 recoveries_run AS "recoveriesRun",escalations,seconds_since_last_success AS "secondsSinceLastSuccess",
 created_at AS "createdAt" FROM notification_health_snapshots WHERE created_at >= $1 ORDER BY created_at,id`, [since]);
 return result.rows;
}
