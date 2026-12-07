import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { TOPIC_FILE_MIME } from "./common-topics";

type Ctx = { supabase: import("@supabase/supabase-js").SupabaseClient; userId: string };

/** Returns one file of a common topic (base64) — administrators only. */
export const getCommonTopicFile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ slug: z.string().regex(/^[a-z0-9-]{1,80}$/), kind: z.enum(["pptx", "pdf", "data", "answers"]) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const ctx = context as unknown as Ctx;
    const { data: isAdmin } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
    if (!isAdmin) throw new Error("Forbidden");
    const { TOPIC_FILES } = await import("./common-topics.server");
    const file = TOPIC_FILES[data.slug]?.[data.kind];
    if (!file) throw new Error("File not found");
    return { name: file.name, mime: TOPIC_FILE_MIME[data.kind], base64: file.base64 };
  });
