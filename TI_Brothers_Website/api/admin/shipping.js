const { databaseRequest, normalizeCity, requireAdmin, requireConfig, sendJson } = require("../../lib/supabase");

module.exports = async (req, res) => {
  const config = requireConfig(res);
  if (!config) return;
  if (!(await requireAdmin(req, res, config))) return;

  if (req.method === "GET") {
    try {
      const rates = await databaseRequest(config, "delivery_rates?select=*&order=city_name.asc");
      return sendJson(res, 200, { rates });
    } catch {
      return sendJson(res, 500, { error: "Impossible de charger les tarifs." });
    }
  }

  if (req.method === "POST") {
    const cityName = String(req.body?.cityName || "").trim();
    const fee = Number(req.body?.fee);
    const active = req.body?.active !== false;
    if (cityName.length < 2 || cityName.length > 100 || !Number.isSafeInteger(fee) || fee < 0 || fee > 5000) {
      return sendJson(res, 400, { error: "Saisissez une ville et un tarif valide en DH." });
    }

    try {
      const rates = await databaseRequest(config, "delivery_rates?on_conflict=city_key&select=*", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=representation" },
        body: JSON.stringify({ city_name: cityName, city_key: normalizeCity(cityName), fee_dh: fee, active }),
      });
      return sendJson(res, 200, { rate: rates[0] });
    } catch {
      return sendJson(res, 500, { error: "Impossible d'enregistrer ce tarif." });
    }
  }

  if (req.method === "DELETE") {
    const cityKey = normalizeCity(String(req.query.city || ""));
    if (!cityKey) return sendJson(res, 400, { error: "Ville invalide." });
    try {
      await databaseRequest(config, `delivery_rates?city_key=eq.${encodeURIComponent(cityKey)}`, { method: "DELETE" });
      return sendJson(res, 200, { ok: true });
    } catch {
      return sendJson(res, 500, { error: "Impossible de supprimer ce tarif." });
    }
  }

  return sendJson(res, 405, { error: "Méthode non autorisée." });
};