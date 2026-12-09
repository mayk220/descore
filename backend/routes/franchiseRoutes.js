const express = require("express");
const db = require("../db");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/me", requireAuth, async (req, res) => {
  const [franchises] = await db.execute(
    `SELECT DISTINCT f.id, f.name, f.image
     FROM franchises f
     JOIN games g ON g.franchise_id = f.id
     JOIN ratings r ON r.game_id = g.id
     WHERE r.user_id = ?
     ORDER BY f.name`,
    [req.user.userId],
  );

  return res.json({ franchises });
});

module.exports = router;
