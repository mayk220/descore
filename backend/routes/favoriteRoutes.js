const express = require("express");
const db = require("../db");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/me", requireAuth, async (req, res) => {
  const [rows] = await db.execute(
    `SELECT f.game_id AS gameId, g.title, g.image
     FROM favorites f
     JOIN games g ON g.id = f.game_id
     WHERE f.user_id = ?
     ORDER BY f.created_at DESC`,
    [req.user.userId],
  );
  return res.json({
    favorites: rows.map((row) => ({ ...row, gameId: Number(row.gameId) })),
  });
});

router.post("/", requireAuth, async (req, res) => {
  const gameId = Number(req.body?.gameId);
  if (!Number.isInteger(gameId) || gameId < 1) {
    return res.status(400).json({ message: "gameId має бути додатним цілим числом" });
  }

  const [games] = await db.execute("SELECT id FROM games WHERE id = ? LIMIT 1", [gameId]);
  if (games.length === 0) {
    return res.status(404).json({ message: "Гру не знайдено" });
  }

  await db.execute("INSERT IGNORE INTO favorites (user_id, game_id) VALUES (?, ?)", [
    req.user.userId,
    gameId,
  ]);
  return res.status(201).json({ message: "Гру додано до улюбленого" });
});

router.delete("/:gameId", requireAuth, async (req, res) => {
  if (!/^[1-9]\d*$/.test(req.params.gameId)) {
    return res.status(400).json({ message: "Некоректний ID гри" });
  }

  await db.execute("DELETE FROM favorites WHERE user_id = ? AND game_id = ?", [
    req.user.userId,
    Number(req.params.gameId),
  ]);
  return res.json({ message: "Гру видалено з улюбленого" });
});

module.exports = router;
