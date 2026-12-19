const { databaseRequest, requireAdmin, requireConfig, sendJson } = require("../../lib/supabase");

const validStatuses = new Set(["new", "confirmed", "shipped", "delivered", "cancelled"]);

module.exports = async (req, res) => {
  const config = requireConfig(res);
  if (!config) return;
  if (req.method !== "PATCH") return sendJson(res, 405, { error: "Méthode non autorisée." });
  if (!(await requireAdmin(req, res, config))) return;

  const id = String(req.query.id || "");
  const status = String(req.body?.status || "");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !validStatuses.has(status)) return sendJson(res, 400, { error: "Commande ou statut invalide." });

  try {
    const updated = await databaseRequest(config, `orders?id=eq.${encodeURIComponent(id)}&select=*`, {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ status }),
    });
    if (!updated.length) return sendJson(res, 404, { error: "Commande introuvable." });
    return sendJson(res, 200, { order: updated[0] });
  } catch {
    return sendJson(res, 500, { error: "Impossible de modifier le statut." });
  }
};