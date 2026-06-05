// Rich Menu management proxy to LINE API
// Actions: create, update, clone, uploadImage, setDefault, cancelDefault, delete,
//          setAlias, deleteAlias, linkUser, unlinkUser, getList
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const body = await req.json();
    const { action, botId, menuId } = body as {
      action: string;
      botId: string;
      menuId?: string;
    };

    if (!action || !botId) return json({ error: "action and botId required" }, 400);

    const { data: bot, error: botErr } = await supabase
      .from("bots")
      .select("*")
      .eq("id", botId)
      .single();
    if (botErr || !bot) return json({ error: "Bot not found" }, 404);

    const auth = { Authorization: `Bearer ${bot.channel_token}` };
    const lineHeaders = { ...auth, "Content-Type": "application/json" };

    // Helper: create rich menu on LINE
    const createOnLine = async (payload: any) => {
      const r = await fetch("https://api.line.me/v2/bot/richmenu", {
        method: "POST",
        headers: lineHeaders,
        body: JSON.stringify(payload),
      });
      const data = await r.json();
      return { ok: r.ok, status: r.status, data };
    };

    // Helper: delete rich menu on LINE
    const deleteOnLine = async (richMenuId: string) => {
      await fetch(`https://api.line.me/v2/bot/richmenu/${richMenuId}`, {
        method: "DELETE",
        headers: auth,
      });
    };

    // Helper: upload image from storage path
    const uploadImageFromStorage = async (richMenuId: string, storagePath: string, contentType?: string) => {
      const { data: fileBlob, error: dlErr } = await supabase.storage
        .from("rich-menus")
        .download(storagePath);
      if (dlErr || !fileBlob) throw new Error(dlErr?.message || "download failed");
      const bin = new Uint8Array(await fileBlob.arrayBuffer());
      const r = await fetch(
        `https://api-data.line.me/v2/bot/richmenu/${richMenuId}/content`,
        {
          method: "POST",
          headers: { ...auth, "Content-Type": contentType || fileBlob.type || "image/png" },
          body: bin,
        },
      );
      if (!r.ok) {
        const t = await r.text();
        throw new Error(`upload image: ${t}`);
      }
    };

    // ---- list rich menus from LINE (sync) ----
    if (action === "getList") {
      const r = await fetch("https://api.line.me/v2/bot/richmenu/list", { headers: auth });
      const d = await r.json();
      return json({ ok: r.ok, list: d });
    }

    // ---- create ----
    if (action === "create") {
      const { name, chatBarText, size, areas, selected = true } = body;
      const payload = { size, selected, name, chatBarText, areas };
      const r = await createOnLine(payload);
      if (!r.ok) return json({ error: r.data }, r.status);

      const { data: row, error: insErr } = await supabase
        .from("rich_menus")
        .insert({
          bot_id: botId,
          name,
          chat_bar_text: chatBarText,
          size,
          areas,
          selected,
          line_rich_menu_id: r.data.richMenuId,
        })
        .select()
        .single();
      if (insErr) return json({ error: insErr.message }, 500);
      return json({ ok: true, menu: row, richMenuId: r.data.richMenuId });
    }

    // ---- update (edit areas/name/chatBar/size — recreates on LINE) ----
    if (action === "update") {
      if (!menuId) return json({ error: "menuId required" }, 400);
      const { name, chatBarText, size, areas, storagePath, contentType, selected = true } = body;
      const { data: row } = await supabase.from("rich_menus").select("*").eq("id", menuId).single();
      if (!row) return json({ error: "menu not found" }, 404);

      // Remember old line_rich_menu_id and alias for re-link
      const oldRichMenuId = row.line_rich_menu_id as string | null;
      const aliasId = row.alias_id as string | null;
      const wasDefault = row.is_default as boolean;

      // Create new on LINE
      const payload = { size, selected, name, chatBarText, areas };
      const r = await createOnLine(payload);
      if (!r.ok) return json({ error: r.data }, r.status);
      const newId = r.data.richMenuId as string;

      // Upload image (use new uploaded image, or reuse old by re-uploading from storage_path stored in DB)
      const path = storagePath || `${botId}/${row.id}.${(row.image_url || "").split(".").pop() || "jpg"}`;
      try {
        await uploadImageFromStorage(newId, path, contentType);
      } catch (e) {
        await deleteOnLine(newId);
        return json({ error: String((e as Error).message) }, 500);
      }

      // Re-attach alias if any
      if (aliasId) {
        // delete old alias then recreate to point to new id
        await fetch(`https://api.line.me/v2/bot/richmenu/alias/${aliasId}`, {
          method: "DELETE",
          headers: auth,
        });
        await fetch("https://api.line.me/v2/bot/richmenu/alias", {
          method: "POST",
          headers: lineHeaders,
          body: JSON.stringify({ richMenuAliasId: aliasId, richMenuId: newId }),
        });
      }

      // Re-set default if was default
      if (wasDefault) {
        await fetch(`https://api.line.me/v2/bot/user/all/richmenu/${newId}`, {
          method: "POST", headers: auth,
        });
      }

      // Delete old on LINE
      if (oldRichMenuId) await deleteOnLine(oldRichMenuId);

      const { data: updated } = await supabase
        .from("rich_menus")
        .update({
          name, chat_bar_text: chatBarText, size, areas,
          selected, line_rich_menu_id: newId,
        })
        .eq("id", menuId)
        .select()
        .single();
      return json({ ok: true, menu: updated, richMenuId: newId });
    }

    // ---- clone (duplicate row only; user must reupload to LINE via uploadImage) ----
    if (action === "clone") {
      if (!menuId) return json({ error: "menuId required" }, 400);
      const { data: src } = await supabase.from("rich_menus").select("*").eq("id", menuId).single();
      if (!src) return json({ error: "menu not found" }, 404);
      const payload = {
        size: src.size, selected: src.selected, name: `${src.name} (Copy)`,
        chatBarText: src.chat_bar_text, areas: src.areas,
      };
      const r = await createOnLine(payload);
      if (!r.ok) return json({ error: r.data }, r.status);

      // copy image in storage if present
      let newImageUrl: string | null = null;
      if (src.image_url) {
        const oldPath = `${botId}/${src.id}.${src.image_url.split(".").pop()?.split("?")[0] || "jpg"}`;
        const ext = src.image_url.split(".").pop()?.split("?")[0] || "jpg";
        const { data: ins } = await supabase
          .from("rich_menus")
          .insert({
            bot_id: botId,
            name: payload.name,
            chat_bar_text: src.chat_bar_text,
            size: src.size,
            areas: src.areas,
            selected: src.selected,
            line_rich_menu_id: r.data.richMenuId,
          })
          .select()
          .single();
        const newPath = `${botId}/${ins!.id}.${ext}`;
        const { data: blob } = await supabase.storage.from("rich-menus").download(oldPath);
        if (blob) {
          await supabase.storage.from("rich-menus").upload(newPath, blob, { upsert: true, contentType: blob.type });
          try {
            await uploadImageFromStorage(r.data.richMenuId, newPath);
            const { data: pub } = supabase.storage.from("rich-menus").getPublicUrl(newPath);
            newImageUrl = pub.publicUrl;
            await supabase.from("rich_menus").update({ image_url: newImageUrl }).eq("id", ins!.id);
          } catch (e) {
            console.error("clone upload failed", e);
          }
        }
        return json({ ok: true, menu: ins });
      } else {
        const { data: ins } = await supabase
          .from("rich_menus")
          .insert({
            bot_id: botId,
            name: payload.name,
            chat_bar_text: src.chat_bar_text,
            size: src.size,
            areas: src.areas,
            selected: src.selected,
            line_rich_menu_id: r.data.richMenuId,
          })
          .select()
          .single();
        return json({ ok: true, menu: ins });
      }
    }

    // ---- upload image ----
    if (action === "uploadImage") {
      const { storagePath, contentType } = body;
      if (!menuId) return json({ error: "menuId required" }, 400);
      const { data: row } = await supabase.from("rich_menus").select("*").eq("id", menuId).single();
      if (!row?.line_rich_menu_id) return json({ error: "richMenuId missing" }, 400);
      if (!storagePath) return json({ error: "storagePath required" }, 400);
      try {
        await uploadImageFromStorage(row.line_rich_menu_id, storagePath, contentType);
      } catch (e) {
        return json({ error: String((e as Error).message) }, 500);
      }
      return json({ ok: true });
    }

    // ---- set/cancel default ----
    if (action === "setDefault") {
      if (!menuId) return json({ error: "menuId required" }, 400);
      const { data: row } = await supabase.from("rich_menus").select("*").eq("id", menuId).single();
      if (!row?.line_rich_menu_id) return json({ error: "richMenuId missing" }, 400);
      const r = await fetch(
        `https://api.line.me/v2/bot/user/all/richmenu/${row.line_rich_menu_id}`,
        { method: "POST", headers: auth },
      );
      if (!r.ok) {
        const t = await r.text();
        return json({ error: t }, r.status);
      }
      await supabase.from("rich_menus").update({ is_default: false }).eq("bot_id", botId);
      await supabase.from("rich_menus").update({ is_default: true }).eq("id", menuId);
      return json({ ok: true });
    }

    if (action === "cancelDefault") {
      const r = await fetch("https://api.line.me/v2/bot/user/all/richmenu", {
        method: "DELETE", headers: auth,
      });
      if (!r.ok && r.status !== 404) {
        const t = await r.text();
        return json({ error: t }, r.status);
      }
      await supabase.from("rich_menus").update({ is_default: false }).eq("bot_id", botId);
      return json({ ok: true });
    }

    // ---- delete ----
    if (action === "delete") {
      if (!menuId) return json({ error: "menuId required" }, 400);
      const { data: row } = await supabase.from("rich_menus").select("*").eq("id", menuId).single();
      if (row?.alias_id) {
        await fetch(`https://api.line.me/v2/bot/richmenu/alias/${row.alias_id}`, {
          method: "DELETE", headers: auth,
        });
      }
      if (row?.line_rich_menu_id) await deleteOnLine(row.line_rich_menu_id);
      await supabase.from("rich_menus").delete().eq("id", menuId);
      return json({ ok: true });
    }

    // ---- alias (for richmenuswitch) ----
    if (action === "setAlias") {
      const { aliasId } = body;
      if (!menuId || !aliasId) return json({ error: "menuId and aliasId required" }, 400);
      const { data: row } = await supabase.from("rich_menus").select("*").eq("id", menuId).single();
      if (!row?.line_rich_menu_id) return json({ error: "richMenuId missing" }, 400);

      // try delete existing alias first (ignore error)
      await fetch(`https://api.line.me/v2/bot/richmenu/alias/${aliasId}`, {
        method: "DELETE", headers: auth,
      });
      const r = await fetch("https://api.line.me/v2/bot/richmenu/alias", {
        method: "POST",
        headers: lineHeaders,
        body: JSON.stringify({ richMenuAliasId: aliasId, richMenuId: row.line_rich_menu_id }),
      });
      if (!r.ok) {
        const t = await r.text();
        return json({ error: t }, r.status);
      }
      // clear alias from other rows that previously held this alias on this bot
      await supabase.from("rich_menus").update({ alias_id: null })
        .eq("bot_id", botId).eq("alias_id", aliasId);
      await supabase.from("rich_menus").update({ alias_id: aliasId }).eq("id", menuId);
      return json({ ok: true });
    }

    if (action === "deleteAlias") {
      const { aliasId } = body;
      if (!aliasId) return json({ error: "aliasId required" }, 400);
      await fetch(`https://api.line.me/v2/bot/richmenu/alias/${aliasId}`, {
        method: "DELETE", headers: auth,
      });
      await supabase.from("rich_menus").update({ alias_id: null })
        .eq("bot_id", botId).eq("alias_id", aliasId);
      return json({ ok: true });
    }

    // ---- per-user link/unlink ----
    if (action === "linkUser") {
      const { lineUserId } = body;
      if (!menuId || !lineUserId) return json({ error: "menuId and lineUserId required" }, 400);
      const { data: row } = await supabase.from("rich_menus").select("*").eq("id", menuId).single();
      if (!row?.line_rich_menu_id) return json({ error: "richMenuId missing" }, 400);
      const r = await fetch(
        `https://api.line.me/v2/bot/user/${lineUserId}/richmenu/${row.line_rich_menu_id}`,
        { method: "POST", headers: auth },
      );
      if (!r.ok) {
        const t = await r.text();
        return json({ error: t }, r.status);
      }
      return json({ ok: true });
    }

    if (action === "unlinkUser") {
      const { lineUserId } = body;
      if (!lineUserId) return json({ error: "lineUserId required" }, 400);
      const r = await fetch(`https://api.line.me/v2/bot/user/${lineUserId}/richmenu`, {
        method: "DELETE", headers: auth,
      });
      if (!r.ok && r.status !== 404) {
        const t = await r.text();
        return json({ error: t }, r.status);
      }
      return json({ ok: true });
    }

    return json({ error: "unknown action" }, 400);
  } catch (e) {
    return json({ error: String(e) }, 500);
  }
});
