import {Pool} from "pg";

const pool = new Pool({
    connectionString: process.env.COCKROACH_URL, // from Vercel env
    ssl: {rejectUnauthorized: false},
});

// CREATE TABLE public.catalog (
// 	id INT8 NOT NULL DEFAULT unique_rowid(),
// 	purchase_monthyear VARCHAR(20) NULL,
// 	image_url STRING NULL,
// 	sno INT8 NULL,
// 	sku VARCHAR(50) NOT NULL,
// 	price_code VARCHAR(20) NULL,
// 	buy_price DECIMAL(12,2) NULL,
// 	gst DECIMAL(5,2) NULL,
// 	mrp DECIMAL(12,2) NULL,
// 	discount DECIMAL(5,2) NULL,
// 	selling_price DECIMAL(12,2) NULL,
// 	quantity INT8 NULL,
// 	category VARCHAR(20) NOT NULL,
// 	created_at TIMESTAMP NOT NULL DEFAULT current_timestamp():::TIMESTAMP,
// 	updated_at TIMESTAMP NOT NULL DEFAULT current_timestamp():::TIMESTAMP,
// 	CONSTRAINT catalog_pkey PRIMARY KEY (id ASC),
// 	UNIQUE INDEX idx_catalog_sku_unique (sku ASC),
// 	INDEX idx_catalog_category (category ASC)
// ) LOCALITY REGIONAL BY TABLE IN PRIMARY REGION

export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({error: "Only POST allowed"});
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
            category,
        } = req.body;

        await pool.query(
            `INSERT INTO catalog
             (purchase_monthyear, image_url, sno, sku, price_code, buy_price, gst, mrp, discount, selling_price,
              quantity, category)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) ON CONFLICT (sku) DO
            UPDATE SET
                purchase_monthyear = EXCLUDED.purchase_monthyear,
                image_url = EXCLUDED.image_url,
                sno = EXCLUDED.sno,
                price_code = EXCLUDED.price_code,
                buy_price = EXCLUDED.buy_price,
                gst = EXCLUDED.gst,
                mrp = EXCLUDED.mrp,
                discount = EXCLUDED.discount,
                selling_price = EXCLUDED.selling_price,
                quantity = EXCLUDED.quantity,
                category = EXCLUDED.category,
                updated_at = NOW()`,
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
                category
            ]
        );

        res.status(200).json({success: true, message: "Inserted/Updated!"});
    } catch (err) {
        console.error("DB Error:", err);
        res.status(500).json({error: "Database insert failed"});
    }
}
