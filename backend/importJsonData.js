// ТІЛЬКИ МІГРАЦІЯ ДАННИХ З JSON В MYSQL. ВСІ ДАНІ ЗЧИТУЮТЬСЯ З БАЗИ ДАННИХ


const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const db = require("./db");

function readJsonArray(fileName) {
  const filePath = path.join(__dirname, "data", fileName);
  if (!fs.existsSync(filePath)) {
    console.log(`Файл ${fileName} відсутній — імпорт пропущено.`);
    return [];
  }

  const data = JSON.parse(fs.readFileSync(filePath, "utf8"));
  if (!Array.isArray(data)) {
    throw new Error(`${fileName} має містити JSON-масив`);
  }
  return data;
}

function validAspect(value) {
  return Number.isInteger(value) && value >= 1 && value <= 10 ? value : null;
}

function reviewFor(rating, aspect) {
  const review = rating.reviews?.[aspect];
  return typeof review === "string" ? review : null;
}

async function importJsonData() {
  const users = readJsonArray("users.json");
  const ratings = readJsonArray("ratings.json");
  const franchises = readJsonArray("franchises.json");
  const games = readJsonArray("games.json");
  const editorials = readJsonArray("editorials.json");
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();
    for (const franchise of franchises) {
      if (typeof franchise.id !== "string" || typeof franchise.name !== "string") {
        throw new Error("Знайдено некоректний запис франшизи в franchises.json");
      }
      await connection.execute(
        `INSERT INTO franchises (id, name, image)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE name = VALUES(name), image = VALUES(image)`,
        [franchise.id, franchise.name, typeof franchise.image === "string" ? franchise.image : null],
      );
    }

    for (const game of games) {
      if (!Number.isInteger(game.id) || typeof game.title !== "string") {
        throw new Error("Знайдено некоректний запис гри в games.json");
      }
      await connection.execute(
        `INSERT INTO games (
           id, franchise_id, title, image, trailer_url, platform, release_label,
           critic_score, critic_reviews_count, description,
           critic_aspect_scores, critic_reviews
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CAST(? AS JSON), CAST(? AS JSON))
         ON DUPLICATE KEY UPDATE
           franchise_id = VALUES(franchise_id),
           title = VALUES(title),
           image = VALUES(image),
           trailer_url = VALUES(trailer_url),
           platform = VALUES(platform),
           release_label = VALUES(release_label),
           critic_score = VALUES(critic_score),
           critic_reviews_count = VALUES(critic_reviews_count),
           description = VALUES(description),
           critic_aspect_scores = VALUES(critic_aspect_scores),
           critic_reviews = VALUES(critic_reviews)`,
        [
          game.id,
          typeof game.franchiseId === "string" ? game.franchiseId : null,
          game.title,
          game.image || null,
          game.trailerUrl || null,
          game.platform || null,
          game.release || null,
          Number.isInteger(game.criticScore) ? game.criticScore : null,
          Number.isInteger(game.criticReviewsCount) ? game.criticReviewsCount : null,
          game.description || null,
          JSON.stringify(game.criticAspectScores || {}),
          JSON.stringify(game.criticReviews || []),
        ],
      );
    }

    for (const editorial of editorials) {
      if (typeof editorial.id !== "string" || typeof editorial.title !== "string") {
        throw new Error("Знайдено некоректний запис статті в editorials.json");
      }
      await connection.execute(
        `INSERT INTO editorials (id, title, subtitle, image, paragraphs, content)
         VALUES (?, ?, ?, ?, CAST(? AS JSON), ?)
         ON DUPLICATE KEY UPDATE
           title = VALUES(title),
           subtitle = VALUES(subtitle),
           image = VALUES(image),
           paragraphs = VALUES(paragraphs),
           content = VALUES(content)`,
        [
          editorial.id,
          editorial.title,
          editorial.subtitle || null,
          editorial.image || null,
          JSON.stringify(editorial.paragraphs || []),
          editorial.content || null,
        ],
      );
    }

    for (const user of users) {
      if (
        !Number.isInteger(user.id) ||
        user.id < 1 ||
        typeof user.email !== "string" ||
        typeof user.username !== "string" ||
        typeof user.passwordHash !== "string"
      ) {
        throw new Error("Знайдено некоректний запис користувача в users.json");
      }

      await connection.execute(
        `INSERT INTO users (id, email, username, password_hash, avatar)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           email = VALUES(email),
           username = VALUES(username),
           password_hash = VALUES(password_hash),
           avatar = VALUES(avatar)`,
        [
          user.id,
          user.email.trim().toLowerCase(),
          user.username.trim(),
          user.passwordHash,
          typeof user.avatar === "string" ? user.avatar : null,
        ],
      );
    }

    for (const item of ratings) {
      if (
        !Number.isInteger(item.userId) ||
        !Number.isInteger(item.gameId) ||
        !Number.isInteger(item.rating) ||
        item.rating < 1 ||
        item.rating > 10
      ) {
        throw new Error("Знайдено некоректний запис оцінки в ratings.json");
      }

      const aspects = item.aspects || {};
      await connection.execute(
        `INSERT INTO ratings (
           user_id, game_id, rating, gameplay, story, design, music,
           gameplay_review, story_review, design_review, music_review
         )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           rating = VALUES(rating),
           gameplay = VALUES(gameplay),
           story = VALUES(story),
           design = VALUES(design),
           music = VALUES(music),
           gameplay_review = VALUES(gameplay_review),
           story_review = VALUES(story_review),
           design_review = VALUES(design_review),
           music_review = VALUES(music_review)`,
        [
          item.userId,
          item.gameId,
          item.rating,
          validAspect(aspects.gameplay),
          validAspect(aspects.story),
          validAspect(aspects.design),
          validAspect(aspects.music),
          reviewFor(item, "gameplay"),
          reviewFor(item, "story"),
          reviewFor(item, "design"),
          reviewFor(item, "music"),
        ],
      );
    }
    await connection.commit();
    console.log(
      `Імпортовано: користувачів — ${users.length}, франшиз — ${franchises.length}, ` +
      `ігор — ${games.length}, статей — ${editorials.length}, оцінок — ${ratings.length}.`,
    );
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

importJsonData()
  .catch((error) => {
    console.error("Не вдалося імпортувати JSON-дані", error);
    process.exitCode = 1;
  })
  .finally(() => db.end());
