// Função serverless da Vercel: guarda a chave no servidor e repassa as chamadas.
// Defina GEN_API_URL e GEN_API_KEY nas variáveis de ambiente do projeto.
// POST → envia a tarefa e devolve { taskId }.  GET ?taskId=... → { status, progress, url, error }.
export default async function handler(req, res) {
  const base = process.env.GEN_API_URL, key = process.env.GEN_API_KEY;
  if (!base) return res.status(501).json({ simulated: true });
  try {
    const url = req.method === "GET" ? `${base}?taskId=${encodeURIComponent(req.query.taskId || "")}` : base;
    const r = await fetch(url, {
      method: req.method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: req.method === "POST" ? JSON.stringify(req.body) : undefined,
    });
    res.status(r.status).json(await r.json());
  } catch (e) {
    res.status(502).json({ error: "Não foi possível contatar a API de geração." });
  }
}
