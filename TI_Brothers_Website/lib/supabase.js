const getConfig = () => ({
  url: process.env.SUPABASE_URL?.replace(/\/$/, ""),
  serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  anonKey: process.env.SUPABASE_ANON_KEY,
});

const sendJson = (res, status, body) => {
  res.status(status);
  res.setHeader("Content-Type", "application/json");
  res.send(JSON.stringify(body));
};

const requireConfig = (res) => {
  const config = getConfig();
  if (!config.url || !config.serviceKey || !config.anonKey) {
    sendJson(res, 503, { error: "Le service de commande n'est pas encore configuré." });
    return null;
  }
  return config;
};

const databaseRequest = async (config, path, options = {}) => {
  const response = await fetch(`${config.url}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: config.serviceKey,
      Authorization: `Bearer ${config.serviceKey}`,
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  const body = await response.text();
  let data;
  try {
    data = body ? JSON.parse(body) : null;
  } catch {
    data = null;
  }
  if (!response.ok) {
    const error = new Error(data?.message || "Erreur de base de données.");
    error.status = response.status;
    throw error;
  }
  return data;
};

const requireAdmin = async (req, res, config) => {
  const token = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) {
    sendJson(res, 401, { error: "Authentification requise." });
    return false;
  }

  try {
    const response = await fetch(`${config.url}/auth/v1/user`, {
      headers: { apikey: config.anonKey, Authorization: `Bearer ${token}` },
    });
    const user = response.ok ? await response.json() : null;
    if (user?.app_metadata?.role !== "admin") {
      sendJson(res, 403, { error: "Accès administrateur requis." });
      return false;
    }
    return true;
  } catch {
    sendJson(res, 401, { error: "Session administrateur invalide." });
    return false;
  }
};

const getProductTotal = (quantity) => {
  const groupsOfThree = Math.floor(quantity / 3);
  const remainder = quantity % 3;
  return groupsOfThree * 159 + (remainder === 2 ? 119 : remainder === 1 ? 69 : 0);
};

const normalizeCity = (city) => city.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase("fr-MA");

module.exports = { databaseRequest, getConfig, getProductTotal, normalizeCity, requireAdmin, requireConfig, sendJson };