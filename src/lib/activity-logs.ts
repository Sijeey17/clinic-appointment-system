
import type { createClient } from "@/lib/supabase/server";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

interface ActivityLogInput {
    actorId: string;
    action: string;
    module: string;
    description: string;
    entityId?: string;
}

export async function logActivity(
    supabase: SupabaseClient,
    input: ActivityLogInput
) {
    const { data, error } = await supabase
        .from("activity_logs")
        .insert({
            actor_id: input.actorId,
            action: input.action,
            module: input.module,
            description: input.description,
            entity_id: input.entityId ?? null,
        })
        .select();

    if (error) {
        console.error("ACTIVITY LOG INSERT FAILED:", error);
        return;
    }

    console.log("ACTIVITY LOG INSERT SUCCESS:", data);
}
