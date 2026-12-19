const { getConfig, sendJson } = require("../lib/supabase");

module.exports = (req, res) => {
  if (req.method !== "GET") return sendJson(res, 405, { error: "Méthode non autorisée." });
  const { url, anonKey } = getConfig();
  if (!url || !anonKey) return sendJson(res, 503, { error: "Configuration Supabase manquante." });
  return sendJson(res, 200, { url, anonKey });
};