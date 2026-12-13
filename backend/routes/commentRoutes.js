const express = require("express");
const sanitizeHtml = require("sanitize-html");
const db = require("../db");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();
const allowedCommentTags = ["b", "strong", "i", "em", "u", "br"];

function formatComment(row) {
  return {
    id: Number(row.id),
    userId: Number(row.user_id),
    author: row.username,
    avatar: row.avatar || "",
    html: row.html,
    createdAt: row.created_at,
    isOfftopic: Boolean(row.is_offtopic),
  };
}

router.get("/", async (req, res) => {
  const [rows] = await db.execute(
    `SELECT c.id, c.user_id, c.html, c.is_offtopic, c.created_at, u.username, u.avatar
     FROM comments c
     JOIN users u ON u.id = c.user_id
     ORDER BY c.created_at DESC, c.id DESC
     LIMIT 100`,
  );
  return res.json({ comments: rows.map(formatComment) });
});

router.post("/", requireAuth, async (req, res) => {
  const { html, isOfftopic = false } = req.body || {};
  if (typeof html !== "string" || html.length > 10000 || typeof isOfftopic !== "boolean") {
    return res.status(400).json({ message: "Некоректний коментар" });
  }

  const sanitizedHtml = sanitizeHtml(html, {
    allowedTags: allowedCommentTags,
    allowedAttributes: {},
  });
  const plainText = sanitizeHtml(sanitizedHtml, { allowedTags: [], allowedAttributes: {} }).trim();
  if (!plainText) {
    return res.status(400).json({ message: "Коментар не може бути порожнім" });
  }

  const [result] = await db.execute(
    "INSERT INTO comments (user_id, html, is_offtopic) VALUES (?, ?, ?)",
    [req.user.userId, sanitizedHtml, isOfftopic],
  );
  const [rows] = await db.execute(
    `SELECT c.id, c.user_id, c.html, c.is_offtopic, c.created_at, u.username, u.avatar
     FROM comments c
     JOIN users u ON u.id = c.user_id
     WHERE c.id = ?`,
    [result.insertId],
  );
  return res.status(201).json(formatComment(rows[0]));
});

router.delete("/:commentId", requireAuth, async (req, res) => {
  if (!/^[1-9]\d*$/.test(req.params.commentId)) {
    return res.status(400).json({ message: "Некоректний ID коментаря" });
  }

  const [result] = await db.execute("DELETE FROM comments WHERE id = ? AND user_id = ?", [
    Number(req.params.commentId),
    req.user.userId,
  ]);
  if (result.affectedRows === 0) {
    return res.status(404).json({ message: "Коментар не знайдено або немає прав на видалення" });
  }

  return res.json({ message: "Коментар видалено" });
});

module.exports = router;
