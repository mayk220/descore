const express = require("express");
const db = require("../db");

const router = express.Router();
function slugify(title) {
  return title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function formatGame(row) {
  return {
    id: row.id,
    title: row.title,
    franchiseId: row.franchise_id,
    image: row.image,
    trailerUrl: row.trailer_url,
    platform: row.platform,
    release: row.release_label,
    criticScore: row.critic_score,
    criticReviewsCount: row.critic_reviews_count,
    description: row.description,
    criticAspectScores: row.critic_aspect_scores || {},
    criticReviews: row.critic_reviews || [],
  };
}

router.get("/", async (req, res) => {
  if (req.query.search !== undefined) {
    if (typeof req.query.search !== "string") {
      return res.status(400).json({ message: "search має бути рядком" });
    }

    const search = req.query.search.trim();
    if (!search) return res.json([]);

    const requestedLimit = req.query.limit === undefined ? 8 : Number(req.query.limit);
    if (!Number.isInteger(requestedLimit) || requestedLimit < 1) {
      return res.status(400).json({ message: "limit має бути додатним цілим числом" });
    }

    const escapedSearch = search.replace(/[!%_]/g, "!$&");
    const [rows] = await db.execute(
      `SELECT id, title, franchise_id, image
       FROM games
       WHERE title LIKE ? ESCAPE '!'
       ORDER BY CASE WHEN title LIKE ? ESCAPE '!' THEN 0 ELSE 1 END, title
       LIMIT ?`,
      [`%${escapedSearch}%`, `${escapedSearch}%`, Math.min(requestedLimit, 20)],
    );

    return res.json(
      rows.map((row) => ({
        id: row.id,
        title: row.title,
        franchiseId: row.franchise_id,
        image: row.image,
      })),
    );
  }

  const [rows] = await db.execute("SELECT * FROM games ORDER BY id");
  return res.json(rows.map(formatGame));
});

router.get("/:gameId", async (req, res) => {
  const identifier = req.params.gameId;
  let rows;
  if (/^\d+$/.test(identifier)) {
    [rows] = await db.execute("SELECT * FROM games WHERE id = ? LIMIT 1", [Number(identifier)]);
  } else {
    [rows] = await db.execute("SELECT * FROM games");
  }
  const game = rows.map(formatGame).find(
    (item) => slugify(item.title) === identifier,
  ) || (rows.length === 1 ? formatGame(rows[0]) : null);

  if (!game) {
    return res.status(404).json({ message: "Гру не знайдено" });
  }

  return res.json(game);
});

module.exports = router;
