import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.COCKROACH_URL, // from Vercel env
  ssl: { rejectUnauthorized: false },
});

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Only GET allowed" });
  }

  try {
    const { sku } = req.query;

    if (!sku) {
      return res.status(400).json({ error: "SKU parameter is required" });
    }

    // Perform LIKE query to search for SKUs matching the pattern
    const result = await pool.query(
      `SELECT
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
        category
      FROM catalog
      WHERE sku ILIKE $1
      ORDER BY sku
      LIMIT 10`,
      [`%${sku}%`]
    );

    res.status(200).json({ 
      success: true, 
      count: result.rows.length,
      data: result.rows 
    });
  } catch (err) {
    console.error("DB Error:", err);
    res.status(500).json({ error: "Database search failed" });
  }
}

