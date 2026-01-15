import express from "express";

const app = express();
app.use(express.json({ limit: "200kb" }));

const API_KEY = process.env.BRIDGE_API_KEY || "CAMBIA_ESTA_CLAVE";
const NODE_URL = process.env.IOTA_NODE_URL || "https://api.testnet.shimmer.network";

function toHexUtf8(s) {
  return Buffer.from(String(s), "utf8").toString("hex");
}

app.get("/health", (req, res) => {
  res.json({ ok: true, node: NODE_URL });
});

app.post("/publish", async (req, res) => {
  try {
    const key = req.headers["x-api-key"];
    if (!key || key !== API_KEY) {
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }

    const { device_id, ts, temp, hum } = req.body || {};
    if (!device_id || !ts || temp == null || hum == null) {
      return res.status(400).json({ ok: false, error: "Campos incompletos" });
    }

    const payload = {
      device_id,
      ts,
      temp,
      hum,
      tz: "America/Guayaquil"
    };

    const tag = toHexUtf8(`CAMARON|${device_id}`);
    const data = toHexUtf8(JSON.stringify(payload));

    const block = {
      payload: { type: 5, tag, data }
    };

    const r = await fetch(`${NODE_URL}/api/core/v2/blocks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(block)
    });

    const out = await r.json();
    return res.json({ ok: true, out });
  } catch (e) {
    return res.status(500).json({ ok: false, error: String(e) });
  }
});

const port = process.env.PORT || 3001;
app.listen(port, "0.0.0.0", () => {
  console.log(`IOTA Bridge running on port ${port}`);
});
