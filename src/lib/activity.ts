import { run, newId, nowIso } from "./db";

export async function logActivity(input: {
  actorId?: string | null;
  actorName?: string;
  action: string;
  entity: string;
  entityId?: string | null;
  summary: string;
}) {
  await run(
    "INSERT INTO activity_logs (id, actor_id, actor_name, action, entity, entity_id, summary, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [newId("log"), input.actorId ?? null, input.actorName ?? "", input.action, input.entity, input.entityId ?? null, input.summary, nowIso()]
  );
}
