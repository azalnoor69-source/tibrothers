const { databaseRequest, normalizeCity, requireConfig, sendJson } = require("../lib/supabase");

module.exports = async (req, res) => {
  if (req.method !== "GET") return sendJson(res, 405, { error: "Méthode non autorisée." });
  const config = requireConfig(res);
  if (!config) return;

  const city = String(req.query.city || "").trim();
  if (!city || city.length > 100) return sendJson(res, 400, { error: "Ville invalide." });

  try {
    const rates = await databaseRequest(config, `delivery_rates?select=city_name,fee_dh&active=eq.true&city_key=eq.${encodeURIComponent(normalizeCity(city))}&limit=1`);
    if (!rates.length) return sendJson(res, 200, { available: false });
    return sendJson(res, 200, { available: true, city: rates[0].city_name, fee: rates[0].fee_dh });
  } catch (error) {
    return sendJson(res, error.status === 404 ? 503 : 500, { error: "Impossible de vérifier les frais de livraison." });
  }
};