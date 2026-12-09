const express = require("express");
const db = require("../db");

const router = express.Router();
function formatEditorial(row) {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    image: row.image,
    paragraphs: row.paragraphs || [],
    content: row.content,
  };
}

router.get("/", async (req, res) => {
  const [rows] = await db.execute("SELECT * FROM editorials ORDER BY id");
  return res.json(rows.map(formatEditorial));
});

router.get("/:editorialId", async (req, res) => {
  const [rows] = await db.execute("SELECT * FROM editorials WHERE id = ? LIMIT 1", [
    req.params.editorialId,
  ]);
  const editorial = rows[0] ? formatEditorial(rows[0]) : null;

  if (!editorial) {
    return res.status(404).json({ message: "Статтю не знайдено" });
  }

  return res.json(editorial);
});

module.exports = router;
