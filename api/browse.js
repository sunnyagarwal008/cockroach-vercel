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
    const {
      category,
      page = 1,
      limit = 10,
      excludeOutOfStock = 'false',
      minPrice,
      maxPrice
    } = req.query;

    // Convert page and limit to integers
    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);

    // Convert excludeOutOfStock to boolean
    const shouldExcludeOutOfStock = excludeOutOfStock === 'true';

    // Validate pagination parameters
    if (isNaN(pageNum) || pageNum < 1) {
      return res.status(400).json({ error: "Page must be a positive integer" });
    }

    if (isNaN(limitNum) || limitNum < 1 || limitNum > 100) {
      return res.status(400).json({ error: "Limit must be between 1 and 100" });
    }

    // Calculate offset
    const offset = (pageNum - 1) * limitNum;

    // Build WHERE clause dynamically
    const conditions = [];
    const params = [];
    let paramIndex = 1;

    // Add category filter if provided
    if (category) {
      conditions.push(`category = $${paramIndex}`);
      params.push(category);
      paramIndex++;
    }

    // Add out of stock filter if enabled
    if (shouldExcludeOutOfStock) {
      conditions.push(`quantity > 0`);
    }

    // Add price range filters if provided
    if (minPrice !== undefined && minPrice !== '') {
      const minPriceNum = parseFloat(minPrice);
      if (!isNaN(minPriceNum)) {
        conditions.push(`selling_price >= $${paramIndex}`);
        params.push(minPriceNum);
        paramIndex++;
      }
    }

    if (maxPrice !== undefined && maxPrice !== '') {
      const maxPriceNum = parseFloat(maxPrice);
      if (!isNaN(maxPriceNum)) {
        conditions.push(`selling_price <= $${paramIndex}`);
        params.push(maxPriceNum);
        paramIndex++;
      }
    }

    // Build final WHERE clause
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) as total FROM catalog ${whereClause}`,
      params
    );
    const totalItems = parseInt(countResult.rows[0].total, 10);
    const totalPages = Math.ceil(totalItems / limitNum);

    // Add pagination parameters
    params.push(limitNum, offset);

    // Fetch paginated products ordered by updated_at (most recent first)
    const result = await pool.query(
      `SELECT
        id,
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
        category,
        created_at,
        updated_at
      FROM catalog
      ${whereClause}
      ORDER BY updated_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`,
      params
    );

    res.status(200).json({
      success: true,
      pagination: {
        page: pageNum,
        limit: limitNum,
        totalItems: totalItems,
        totalPages: totalPages,
        hasNextPage: pageNum < totalPages,
        hasPrevPage: pageNum > 1,
      },
      data: result.rows,
    });
  } catch (err) {
    console.error("DB Error:", err);
    res.status(500).json({ error: "Database browse failed" });
  }
}

