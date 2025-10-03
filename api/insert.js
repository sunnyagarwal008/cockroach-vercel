import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.COCKROACH_URL, // from Vercel env
  ssl: { rejectUnauthorized: false },
});

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Only POST allowed" });
  }

  try {
    const {
      purchase_monthyear,
      image_url,
      sno,
      sku,
      price_code,
      buy_price,
      gst,
      mrp,
      discount,
      selling_price,
      quantity,
    } = req.body;

    await pool.query(
      `INSERT INTO catalog 
      (purchase_monthyear, image_url, sno, sku, price_code, buy_price, gst, mrp, discount, selling_price, quantity)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      ON CONFLICT (sku) DO UPDATE SET
        purchase_monthyear = EXCLUDED.purchase_monthyear,
        image_url = EXCLUDED.image_url,
        sno = EXCLUDED.sno,
        price_code = EXCLUDED.price_code,
        buy_price = EXCLUDED.buy_price,
        gst = EXCLUDED.gst,
        mrp = EXCLUDED.mrp,
        discount = EXCLUDED.discount,
        selling_price = EXCLUDED.selling_price,
        quantity = EXCLUDED.quantity`,
      [
        purchase_monthyear,
        image_url,
        sno,
        sku,
        price_code,
        buy_price,
        gst,
        mrp,
        discount,
        selling_price,
        quantity,
      ]
    );

    res.status(200).json({ success: true, message: "Inserted/Updated!" });
  } catch (err) {
    console.error("DB Error:", err);
    res.status(500).json({ error: "Database insert failed" });
  }
}
