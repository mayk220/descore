import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import AccountModal from "../components/AccountModal";
import heroImage from "../assets/hero.png";
import { useApi } from "../hooks/useApi";
import { gameSlug } from "../utils/gameSlug";
import styles from "../styles/ProfilePage.module.css";

const avatarUrl =
  "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR15psFaVkvp5kMTV8iP7FVpJdoK81GUN4ES3GHd4xPSwPpp4XDIRFPMjWa&s=10";
const gameCoverImages = {
  "Resident Evil 3":
    "https://cdn.cloudflare.steamstatic.com/steam/apps/952060/library_600x900_2x.jpg",
  "Resident Evil 2":
    "https://cdn.cloudflare.steamstatic.com/steam/apps/883710/library_600x900_2x.jpg",
  "Shotgun King: The Final Checkmate":
    "https://cdn.cloudflare.steamstatic.com/steam/apps/1972440/library_600x900_2x.jpg",
  "The Witcher 3: Wild Hunt - Blood and Wine":
    "https://cdn.cloudflare.steamstatic.com/steam/apps/292030/library_600x900_2x.jpg",
  "Hollow Knight: Silksong":
    "https://cdn.cloudflare.steamstatic.com/steam/apps/1030300/library_600x900_2x.jpg",
};
const ratingsStorageKey = "descoreRatings";
const deletedGamesStorageKey = "descoreDeletedGames";
const aspectLabels = {
  Геймплей: ["Gameplay", "gameplay"],
  Сюжет: ["Story", "story"],
  "Графіка/Дизайн": ["Design/Graphics", "design"],
  Графіка: ["Design/Graphics", "design"],
  Музика: ["Music", "music"],
  Звук: ["Sound", "music"],
};

function sanitizeCommentHtml(html) {
  const container = document.createElement("div");
  container.innerHTML = html;
  container.querySelectorAll("*").forEach((element) => {
    const tagName = element.tagName.toLowerCase();
    if (!["b", "strong", "i", "em", "u", "br"].includes(tagName)) {
      element.replaceWith(...element.childNodes);
      return;
    }
    [...element.attributes].forEach((attribute) => element.removeAttribute(attribute.name));
  });
  return container.innerHTML;
}

function getDeletedGameTitles() {
  try {
    const parsedTitles = JSON.parse(localStorage.getItem(deletedGamesStorageKey) || "[]");
    return new Set(Array.isArray(parsedTitles) ? parsedTitles : []);
  } catch {
    return new Set();
  }
}

function getHistoryGames() {
  let savedRatings;
  const deletedGames = getDeletedGameTitles();
  try {
    const parsedRatings = JSON.parse(localStorage.getItem(ratingsStorageKey) || "[]");
    savedRatings = Array.isArray(parsedRatings) ? parsedRatings : [];
  } catch {
    savedRatings = [];
  }

  const activeRatings = savedRatings
    .filter((game) => !deletedGames.has(game.title))
    .map((game) => ({ ...game, image: gameCoverImages[game.title] || game.image }));
  return activeRatings;
}

function hasReview(game) {
  return Object.values(game.reviews || {}).some(
    (review) => typeof review === "string" && review.trim().length > 0,
  );
}

function hasRating(game) {
  return Number.isFinite(Number(game.rating)) && Number(game.rating) >= 1;
}

function getStoredUserId() {
  try {
    const user = JSON.parse(localStorage.getItem("descoreUser") || "null");
    return Number.isInteger(Number(user?.id)) ? Number(user.id) : null;
  } catch {
    return null;
  }
}

function formatCommentDate(date) {
  if (!date) return "";
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? date : parsedDate.toLocaleDateString("uk-UA");
}

function formatRatedDate(date) {
  if (!date) return "Оцінено";
  const parsedDate = new Date(date);
  const formattedDate = Number.isNaN(parsedDate.getTime())
    ? date
    : parsedDate.toLocaleDateString("uk-UA", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
  return `Оцінено ${formattedDate}`;
}

function formatActivityDate(date) {
  if (!date) return "невідомо";
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "невідомо";

  const today = new Date();
  const todayStart = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const activityStart = Date.UTC(
    parsedDate.getFullYear(),
    parsedDate.getMonth(),
    parsedDate.getDate(),
  );
  const daysSinceActivity = Math.max(0, Math.floor((todayStart - activityStart) / 86_400_000));
  if (daysSinceActivity === 0) return "сьогодні";

  const count = daysSinceActivity > 30 ? Math.floor(daysSinceActivity / 30) : daysSinceActivity;
  const unit = daysSinceActivity > 30 ? "місяць" : "день";
  const pluralForm = new Intl.PluralRules("uk").select(count);
  const unitLabel =
    unit === "місяць"
      ? { one: "місяць", few: "місяці", many: "місяців" }[pluralForm]
      : { one: "день", few: "дні", many: "днів" }[pluralForm];

  return `${count} ${unitLabel}`;
}

function formatJoinedDate(date) {
  if (!date) return "невідомо";
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "невідомо";

  return parsedDate.toLocaleDateString("uk-UA", { month: "long", year: "numeric" });
}

function ProfilePage() {
  const { request } = useApi();
  const location = useLocation();
  const navigate = useNavigate();
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isRegistered, setIsRegistered] = useState(() =>
    Boolean(localStorage.getItem("userName") && localStorage.getItem("descoreToken")),
  );
  const [accountMode, setAccountMode] = useState("register");
  const commentEditorRef = useRef(null);
  const [comments, setComments] = useState([]);
  const [commentError, setCommentError] = useState("");
  const [isOfftopic, setIsOfftopic] = useState(false);
  const isHistoryOpen = new URLSearchParams(location.search).get("view") === "ratings";
  const [expandedGame, setExpandedGame] = useState(null);
  const [pendingDeleteCommentId, setPendingDeleteCommentId] = useState(null);
  const [editingTitle, setEditingTitle] = useState(null);
  const [editingForm, setEditingForm] = useState(null);
  const [ratingError, setRatingError] = useState("");
  const [favoriteError, setFavoriteError] = useState("");
  const [pendingFavoriteIds, setPendingFavoriteIds] = useState(() => new Set());
  const [isProfileEditing, setIsProfileEditing] = useState(false);
  const [profileForm, setProfileForm] = useState(() => {
    try {
      const savedUser = JSON.parse(localStorage.getItem("descoreUser") || "null");
      return {
        username: savedUser?.username || localStorage.getItem("userName") || "",
        email: savedUser?.email || localStorage.getItem("userEmail") || "",
        avatar: savedUser?.avatar || "",
      };
    } catch {
      return {
        username: localStorage.getItem("userName") || "",
        email: localStorage.getItem("userEmail") || "",
        avatar: "",
      };
    }
  });
  const [profileDates, setProfileDates] = useState({ createdAt: null });
  const [profileLoadError, setProfileLoadError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [favoriteGames, setFavoriteGames] = useState([]);
  const [historyGames, setHistoryGames] = useState(getHistoryGames);
  const [gameCatalog, setGameCatalog] = useState([]);
  const [franchises, setFranchises] = useState([]);
  const [franchiseError, setFranchiseError] = useState("");
  const username = profileForm.username || "Username";
  const profileAvatar = profileForm.avatar || avatarUrl;
  const ratedGamesCount = historyGames.filter(hasRating).length;
  const reviewedGamesCount = historyGames.filter(hasReview).length;
  const currentUserId = getStoredUserId();

  useEffect(() => {
    request("/comments")
      .then(({ comments: savedComments }) => {
        setComments(savedComments);
        setCommentError("");
      })
      .catch((error) => {
        setCommentError(error.message || "Не вдалося завантажити коментарі");
      });

    const token = localStorage.getItem("descoreToken");
    if (!token) return;

    const headers = { Authorization: `Bearer ${token}` };
    request("/auth/me", { headers })
      .then((user) => {
        setProfileForm({
          username: user.username || "",
          email: user.email || "",
          avatar: user.avatar || "",
        });
        setProfileDates({ createdAt: user.createdAt });
        setProfileLoadError("");
      })
      .catch((error) => {
        setProfileLoadError(error.message || "Не вдалося завантажити дані профілю");
      });

    request("/favorites/me", { headers })
      .then(({ favorites }) => {
        setFavoriteGames(favorites.map((favorite) => Number(favorite.gameId)));
        setFavoriteError("");
      })
      .catch((error) => {
        setFavoriteError(error.message || "Не вдалося завантажити улюблене");
      });

    request("/franchises/me", { headers })
      .then(({ franchises: ratedFranchises }) => {
        setFranchises(ratedFranchises);
        setFranchiseError("");
      })
      .catch((error) => {
        setFranchiseError(error.message || "Не вдалося завантажити франшизи");
        console.error("Не вдалося завантажити франшизи профілю", error);
      });

    Promise.all([request("/ratings/me", { headers }), request("/games")])
      .then(([{ ratings }, catalog]) => {
        setGameCatalog(catalog);
        const catalogById = new Map(catalog.map((game) => [Number(game.id), game]));
        const backendRatings = ratings
          .map((item) => {
            const game = catalogById.get(Number(item.gameId));
            if (!game) return null;

            const aspects = item.aspects || {};
            return {
              ...game,
              gameId: item.gameId,
              rating: item.rating,
              scores: aspects,
              reviews: item.reviews || {},
              details: {
                Геймплей: aspects.gameplay ?? item.rating,
                Сюжет: aspects.story ?? item.rating,
                "Графіка/Дизайн": aspects.design ?? item.rating,
                Музика: aspects.music ?? item.rating,
              },
            };
          })
          .filter(Boolean);

        setHistoryGames(backendRatings);
      })
      .catch((error) => console.error("Не вдалося завантажити оцінки профілю", error));
  }, [request, isRegistered]);

  function getGameId(game) {
    const catalogGame = gameCatalog.find((item) => item.title === game.title);
    const gameId = Number(game.gameId || game.id || catalogGame?.id);
    return Number.isInteger(gameId) && gameId > 0 ? gameId : null;
  }

  function isFavorite(game) {
    const gameId = getGameId(game);
    return gameId !== null && favoriteGames.includes(gameId);
  }

  async function toggleFavorite(game) {
    const gameId = getGameId(game);
    const token = localStorage.getItem("descoreToken");
    if (!token) {
      setFavoriteError("Увійдіть в акаунт, щоб зберігати улюблені ігри");
      return;
    }
    if (gameId === null) {
      setFavoriteError("Не вдалося знайти гру в каталозі");
      return;
    }

    const removing = favoriteGames.includes(gameId);
    setFavoriteError("");
    setPendingFavoriteIds((current) => new Set(current).add(gameId));
    try {
      await request(removing ? `/favorites/${gameId}` : "/favorites", {
        method: removing ? "DELETE" : "POST",
        headers: { Authorization: `Bearer ${token}` },
        ...(removing ? {} : { body: JSON.stringify({ gameId }) }),
      });
      setFavoriteGames((current) =>
        removing
          ? current.filter((favoriteId) => favoriteId !== gameId)
          : current.includes(gameId)
            ? current
            : [...current, gameId],
      );
    } catch (error) {
      setFavoriteError(error.message || "Не вдалося оновити улюблене");
    } finally {
      setPendingFavoriteIds((current) => {
        const next = new Set(current);
        next.delete(gameId);
        return next;
      });
    }
  }

  async function submitComment() {
    const editor = commentEditorRef.current;
    const text = editor?.textContent?.trim();
    if (!text) return;

    const token = localStorage.getItem("descoreToken");
    if (!token) {
      setCommentError("Увійдіть в акаунт, щоб залишити коментар");
      return;
    }

    setCommentError("");
    try {
      const newComment = await request("/comments", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          html: sanitizeCommentHtml(editor.innerHTML),
          isOfftopic,
        }),
      });
      setComments((current) => [newComment, ...current]);
      editor.innerHTML = "";
      setIsOfftopic(false);
    } catch (error) {
      setCommentError(error.message || "Не вдалося опублікувати коментар");
    }
  }

  function applyFormatting(command) {
    commentEditorRef.current?.focus();
    document.execCommand(command);
  }

  async function deleteComment(commentId) {
    const token = localStorage.getItem("descoreToken");
    if (!token) {
      setCommentError("Увійдіть в акаунт, щоб видалити коментар");
      return;
    }

    setCommentError("");
    try {
      await request(`/comments/${commentId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      setComments((current) =>
        current.filter((publishedComment) => publishedComment.id !== commentId),
      );
      setPendingDeleteCommentId(null);
    } catch (error) {
      setCommentError(error.message || "Не вдалося видалити коментар");
    }
  }

  function editRating(game) {
    setRatingError("");
    setEditingTitle(game.title);
    setEditingForm({
      overall: game.rating || "",
      scores: {
        gameplay: game.scores?.gameplay ?? game.details?.Геймплей ?? "",
        story: game.scores?.story ?? game.details?.Сюжет ?? "",
        design:
          game.scores?.design ?? game.details?.["Графіка/Дизайн"] ?? game.details?.Графіка ?? "",
        music: game.scores?.music ?? game.details?.Музика ?? game.details?.Звук ?? "",
      },
      reviews: {
        gameplay: game.reviews?.gameplay || "",
        story: game.reviews?.story || "",
        design: game.reviews?.design || "",
        music: game.reviews?.music || "",
      },
    });
  }

  function updateEditingScore(name, value) {
    const nextValue = value === "" ? "" : Math.max(1, Math.min(10, Number(value)));
    setEditingForm((current) => ({
      ...current,
      scores: { ...current.scores, [name]: nextValue },
    }));
  }

  async function saveEditedRating(game) {
    const scoredValues = Object.values(editingForm.scores).filter(Boolean);
    const averageScore =
      scoredValues.reduce((total, score) => total + Number(score), 0) / scoredValues.length || 0;
    const rating = Number(editingForm.overall || Math.round(averageScore));
    const aspects = Object.fromEntries(
      Object.entries(editingForm.scores).map(([name, score]) => [name, Number(score)]),
    );
    if (
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 10 ||
      Object.values(aspects).some((score) => !Number.isInteger(score) || score < 1 || score > 10)
    ) {
      setRatingError("Заповніть загальну оцінку та всі оцінки аспектів від 1 до 10");
      return;
    }

    const gameId =
      game.gameId ||
      game.id ||
      gameCatalog.find((backendGame) => backendGame.title === game.title)?.id;

    if (gameId) {
      try {
        await request("/ratings", {
          method: "POST",
          headers: { Authorization: `Bearer ${localStorage.getItem("descoreToken")}` },
          body: JSON.stringify({
            gameId: Number(gameId),
            rating,
            aspects,
            reviews: editingForm.reviews,
          }),
        });
      } catch (error) {
        setRatingError(error.message || "Не вдалося оновити оцінку гри");
        return;
      }
    }

    const updatedGame = {
      ...game,
      gameId: gameId ? Number(gameId) : game.gameId,
      date: new Date().toLocaleDateString("uk-UA"),
      rating,
      details: {
        Геймплей: editingForm.scores.gameplay || "—",
        Сюжет: editingForm.scores.story || "—",
        "Графіка/Дизайн": editingForm.scores.design || "—",
        Музика: editingForm.scores.music || "—",
      },
      scores: aspects,
      reviews: Object.fromEntries(
        Object.entries(editingForm.reviews).map(([name, review]) => [name, review.trim()]),
      ),
    };

    let savedRatings;
    try {
      const parsedRatings = JSON.parse(localStorage.getItem(ratingsStorageKey) || "[]");
      savedRatings = Array.isArray(parsedRatings) ? parsedRatings : [];
    } catch {
      savedRatings = [];
    }
    const updatedRatings = [
      updatedGame,
      ...savedRatings.filter((savedGame) => savedGame.title !== game.title),
    ];
    localStorage.setItem(ratingsStorageKey, JSON.stringify(updatedRatings));
    setHistoryGames(getHistoryGames());
    setEditingTitle(null);
    setEditingForm(null);
    setRatingError("");
  }

  async function deleteRating(game) {
    setRatingError("");
    const mappedGameId = gameCatalog.find((backendGame) => backendGame.title === game.title)?.id;
    const gameId = Number(game.gameId || mappedGameId);
    if (gameId && import.meta.env.VITE_API_URL) {
      const token = localStorage.getItem("descoreToken");
      if (!token) {
        setRatingError("Увійдіть в акаунт, щоб видалити оцінку з бази");
        return;
      }

      try {
        await request(`/ratings/${gameId}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch (error) {
        setRatingError(error.message || "Не вдалося видалити оцінку");
        return;
      }
    }

    let savedRatings;
    try {
      const parsedRatings = JSON.parse(localStorage.getItem(ratingsStorageKey) || "[]");
      savedRatings = Array.isArray(parsedRatings) ? parsedRatings : [];
    } catch {
      savedRatings = [];
    }
    const updatedRatings = savedRatings.filter((savedGame) => savedGame.title !== game.title);
    let deletedGames;
    try {
      const parsedDeletedGames = JSON.parse(localStorage.getItem(deletedGamesStorageKey) || "[]");
      deletedGames = Array.isArray(parsedDeletedGames) ? parsedDeletedGames : [];
    } catch {
      deletedGames = [];
    }
    localStorage.setItem(ratingsStorageKey, JSON.stringify(updatedRatings));
    localStorage.setItem(
      deletedGamesStorageKey,
      JSON.stringify([...new Set([...deletedGames, game.title])]),
    );
    const remainingHistory = historyGames.filter((ratedGame) => ratedGame.title !== game.title);
    setHistoryGames(remainingHistory);
    const remainingGameIds = new Set(
      remainingHistory
        .filter(hasRating)
        .map((ratedGame) => Number(ratedGame.gameId || ratedGame.id)),
    );
    const remainingFranchiseIds = new Set(
      gameCatalog
        .filter((catalogGame) => remainingGameIds.has(Number(catalogGame.id)))
        .map((catalogGame) => catalogGame.franchiseId)
        .filter(Boolean),
    );
    setFranchises((current) =>
      current.filter((franchise) => remainingFranchiseIds.has(franchise.id)),
    );
    setEditingTitle(null);
    setEditingForm(null);
    setRatingError("");
  }

  function chooseProfilePhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setProfileError("Оберіть файл зображення");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setProfileError("Фото завелике. Максимальний розмір — 2 МБ");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setProfileForm((current) => ({ ...current, avatar: String(reader.result) }));
      setProfileError("");
    };
    reader.onerror = () => setProfileError("Не вдалося прочитати фото");
    reader.readAsDataURL(file);
  }

  async function saveProfile() {
    setProfileError("");
    try {
      const updatedUser = await request("/auth/me", {
        method: "PATCH",
        headers: { Authorization: `Bearer ${localStorage.getItem("descoreToken")}` },
        body: JSON.stringify(profileForm),
      });
      localStorage.setItem("descoreUser", JSON.stringify(updatedUser));
      localStorage.setItem("userName", updatedUser.username);
      localStorage.setItem("userEmail", updatedUser.email);
      localStorage.setItem("descoreToken", updatedUser.token);
      setProfileForm({
        username: updatedUser.username,
        email: updatedUser.email,
        avatar: updatedUser.avatar || "",
      });
      setProfileDates({ createdAt: updatedUser.createdAt });
      setIsProfileEditing(false);
    } catch (error) {
      setProfileError(error.message || "Не вдалося зберегти профіль");
    }
  }

  return (
    <div className={styles["profile-page"]}>
      <Header
        isRegistered={isRegistered}
        onRegisterClick={() => {
          setAccountMode("register");
          setIsAccountOpen(true);
        }}
        onLoggedOut={() => {
          setIsRegistered(false);
          navigate("/", { replace: true });
        }}
      />
      <AccountModal
        key={accountMode}
        isOpen={isAccountOpen}
        mode={accountMode}
        onClose={() => setIsAccountOpen(false)}
        onRegistered={() => setIsRegistered(true)}
      />

      <main className={styles["main-content"]}>
        <section
          className={styles["profile-card"]}
          style={{ backgroundImage: `url(${heroImage})` }}
        >
          <div className={styles["profile-card-content"]}>
            <div className={styles["avatar"]}>
              <img src={profileAvatar} alt="Аватар" className={styles["avatar-img"]} />
              <i
                className={
                  styles["fa-solid"] + " " + styles["fa-circle-user"] + " " + styles["fa-5x"]
                }
              ></i>
            </div>
            <div className={styles["profile-info"]}>
              <h2>{username}</h2>
              <p>{profileForm.email}</p>
              <p className={styles["profile-activity"]}>
                Активність: {formatActivityDate(profileDates.createdAt)}
              </p>
              <p className={styles["joined"]}>
                Приєднався: {formatJoinedDate(profileDates.createdAt)}
              </p>
              {profileLoadError && (
                <p className={styles["profile-edit-error"]} role="alert">
                  {profileLoadError}
                </p>
              )}
              <button
                type="button"
                className={styles["edit-profile-button"]}
                onClick={() => {
                  setProfileError("");
                  setIsProfileEditing((current) => !current);
                }}
              >
                {isProfileEditing ? "Скасувати" : "Редагувати профіль"}
              </button>
            </div>
          </div>
          {isProfileEditing && (
            <div className={styles["profile-edit-form"]}>
              <label>
                Нік
                <input
                  value={profileForm.username}
                  onChange={(event) =>
                    setProfileForm((current) => ({ ...current, username: event.target.value }))
                  }
                />
              </label>
              <label>
                Gmail
                <input
                  type="email"
                  value={profileForm.email}
                  onChange={(event) =>
                    setProfileForm((current) => ({ ...current, email: event.target.value }))
                  }
                />
              </label>
              <label>
                Фото профілю
                <input type="file" accept="image/*" onChange={chooseProfilePhoto} />
              </label>
              {profileError && <p className={styles["profile-edit-error"]}>{profileError}</p>}
              <button type="button" onClick={saveProfile}>
                Зберегти зміни
              </button>
            </div>
          )}
        </section>

        {isHistoryOpen ? (
          <section className={styles["game-history"]}>
            <div className={styles["history-heading"]}>
              <button
                type="button"
                className={styles["back-button"]}
                onClick={() => navigate("/profile")}
              >
                ← Профіль
              </button>
              <h1>Мої оцінки та відгуки</h1>
            </div>
            <p className={styles["history-count"]}>Оцінено ігор: {historyGames.length}</p>
            {ratingError && !editingTitle && (
              <p className={styles["rating-editor-error"]}>{ratingError}</p>
            )}
            {historyGames.length === 0 && (
              <p className={styles["history-count"]}>Ще немає оцінених ігор.</p>
            )}
            <div className={styles["history-grid"]}>
              {historyGames.map((game) => (
                <article className={styles["history-card"]} key={game.title}>
                  <div className={styles["history-card-main"]}>
                    <button
                      type="button"
                      className={`${styles["favorite-button"]} ${isFavorite(game) ? styles["is-favorite"] : ""}`}
                      aria-label={
                        isFavorite(game)
                          ? `Прибрати ${game.title} з улюбленого`
                          : `Додати ${game.title} в улюблене`
                      }
                      disabled={getGameId(game) === null || pendingFavoriteIds.has(getGameId(game))}
                      onClick={() => toggleFavorite(game)}
                    >
                      ★
                    </button>
                    {game.gameId || game.id ? (
                      <Link
                        to={`/game/${gameSlug(game.title)}`}
                        className={styles["history-game-cover"]}
                        aria-label={`Відкрити сторінку гри ${game.title}`}
                      >
                        <img src={game.image} alt={game.title} />
                      </Link>
                    ) : (
                      <img src={game.image} alt={game.title} />
                    )}
                    <div>
                      {game.gameId || game.id ? (
                        <Link
                          to={`/game/${gameSlug(game.title)}`}
                          className={styles["history-game-title"]}
                        >
                          <h2>{game.title}</h2>
                        </Link>
                      ) : (
                        <h2>{game.title}</h2>
                      )}
                      <p className={styles["review-date"]}>{formatRatedDate(game.date)}</p>
                      <div className={styles["rating-line"]}>
                        <span>{game.rating}</span> Моя оцінка
                      </div>
                      {editingTitle === game.title && editingForm ? (
                        <RatingEditor
                          form={editingForm}
                          onOverallChange={(value) =>
                            setEditingForm((current) => ({ ...current, overall: value }))
                          }
                          onScoreChange={updateEditingScore}
                          onReviewChange={(name, value) =>
                            setEditingForm((current) => ({
                              ...current,
                              reviews: { ...current.reviews, [name]: value },
                            }))
                          }
                          onSave={() => saveEditedRating(game)}
                          onCancel={() => {
                            setEditingTitle(null);
                            setEditingForm(null);
                            setRatingError("");
                          }}
                          error={ratingError}
                        />
                      ) : (
                        <>
                          <button
                            type="button"
                            className={styles["details-button"]}
                            onClick={() =>
                              setExpandedGame(expandedGame === game.title ? null : game.title)
                            }
                          >
                            Подивитись детально
                          </button>
                          {expandedGame === game.title && (
                            <div className={styles["rating-details"]}>
                              {Object.entries(game.details).map(([aspect, rating]) => {
                                const [label, reviewKey] = aspectLabels[aspect] || [aspect, ""];
                                const review = game.reviews?.[reviewKey]?.trim();
                                return (
                                  <div className={styles["rating-detail-group"]} key={aspect}>
                                    <div className={styles["rating-detail"]}>
                                      <span>{label}</span>
                                      <strong>{rating}/10</strong>
                                    </div>
                                    {review && <p className={styles["aspect-review"]}>{review}</p>}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  <div className={styles["history-card-actions"]}>
                    <button type="button" onClick={() => editRating(game)}>
                      Редагувати оцінку
                    </button>
                    <button type="button" onClick={() => deleteRating(game)}>
                      Видалити оцінку
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : (
          <>
            <section className={styles["profile-stats"]}>
              <h2>Моя активність</h2>
              <ul>
                <li>
                  Оцінок ігор: <span className={styles["value"]}>{ratedGamesCount}</span>
                </li>
                <li>
                  Відгуків: <span className={styles["value"]}>{reviewedGamesCount}</span>
                </li>
                <li>
                  Улюблені жанри: <span className={styles["value"]}>RPG, Metroidvania</span>
                </li>
              </ul>
              <button
                type="button"
                className={styles["history-button"]}
                onClick={() => navigate("/profile?view=ratings")}
              >
                Історія ігор
              </button>
            </section>

            <section className={styles["favorites"]}>
              <h2>Улюблене</h2>
              {favoriteError && <p role="alert">{favoriteError}</p>}
              {favoriteGames.length === 0 ? (
                <p>Список улюбленого пустий</p>
              ) : (
                <div className={styles["favorite-games"]}>
                  {gameCatalog
                    .filter((game) => favoriteGames.includes(Number(game.id)))
                    .map((game) => (
                      <div className={styles["favorite-game"]} key={game.title}>
                        <Link
                          to={`/game/${gameSlug(game.title)}`}
                          aria-label={`Відкрити сторінку гри ${game.title}`}
                        >
                          <img src={game.image} alt={game.title} />
                          <span>{game.title}</span>
                        </Link>
                      </div>
                    ))}
                </div>
              )}
            </section>

            <section className={styles["franchises"]}>
              <h2>Франшизи</h2>
              {franchiseError ? (
                <p role="alert">{franchiseError}</p>
              ) : franchises.length ? (
                <div className={styles["franchise-grid"]}>
                  {franchises.map((franchise) => (
                    <article className={styles["franchise-card"]} key={franchise.id}>
                      <img src={franchise.image} alt={franchise.name} />
                      <span>{franchise.name}</span>
                    </article>
                  ))}
                </div>
              ) : (
                <p>Оціни гру, щоб побачити її франшизу.</p>
              )}
            </section>
            <section className={styles["comment-box"]}>
              <h2>Твій коментар</h2>
              <div className={styles["comment-tools"]}>
                <button
                  type="button"
                  title="Жирний"
                  aria-label="Жирний"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormatting("bold")}
                >
                  <b>B</b>
                </button>
                <button
                  type="button"
                  title="Курсив"
                  aria-label="Курсив"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormatting("italic")}
                >
                  <i>I</i>
                </button>
                <button
                  type="button"
                  title="Підкреслений"
                  aria-label="Підкреслений"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => applyFormatting("underline")}
                >
                  <u>U</u>
                </button>
              </div>
              <div
                ref={commentEditorRef}
                className={styles["comment-editor"]}
                contentEditable
                role="textbox"
                aria-label="Текст коментаря"
                data-placeholder="Текст коментаря"
                suppressContentEditableWarning
              />
              <div className={styles["comment-actions"]}>
                <button type="button" className={styles["write-btn"]} onClick={submitComment}>
                  Написати
                </button>
                <button
                  type="button"
                  className={`${styles["offtopic-btn"]} ${isOfftopic ? styles["is-active"] : ""}`}
                  onClick={() => setIsOfftopic((current) => !current)}
                >
                  Оффтоп
                </button>
              </div>
              {commentError && <p role="alert">{commentError}</p>}
              {comments.length > 0 && (
                <div className={styles["published-comments"]}>
                  <h3>Коментарі</h3>
                  {comments.map((publishedComment) => (
                    <article className={styles["published-comment"]} key={publishedComment.id}>
                      {Number(publishedComment.userId) === currentUserId && (
                        <button
                          type="button"
                          className={styles["delete-comment-button"]}
                          aria-label="Видалити коментар"
                          title="Видалити коментар"
                          onClick={() => setPendingDeleteCommentId(publishedComment.id)}
                        >
                          &times;
                        </button>
                      )}
                      {pendingDeleteCommentId === publishedComment.id && (
                        <div className={styles["comment-delete-confirm"]}>
                          <span>Видалити?</span>
                          <button type="button" onClick={() => deleteComment(publishedComment.id)}>
                            Так
                          </button>
                          <button type="button" onClick={() => setPendingDeleteCommentId(null)}>
                            Скасувати
                          </button>
                        </div>
                      )}
                      <div className={styles["published-comment-meta"]}>
                        <img
                          src={publishedComment.avatar || avatarUrl}
                          alt=""
                          className={styles["comment-avatar"]}
                        />
                        <strong>{publishedComment.author}</strong>
                        <span>
                          {formatCommentDate(publishedComment.createdAt || publishedComment.date)}
                        </span>
                        {publishedComment.isOfftopic && <em>Оффтоп</em>}
                      </div>
                      <div
                        className={styles["published-comment-body"]}
                        dangerouslySetInnerHTML={{
                          __html: sanitizeCommentHtml(publishedComment.html),
                        }}
                      />
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <footer className={styles["footer"]}>
        <p>&copy; 2026 Descore. Всі права захищені.</p>
      </footer>
    </div>
  );
}

function RatingEditor({
  form,
  onOverallChange,
  onScoreChange,
  onReviewChange,
  onSave,
  onCancel,
  error,
}) {
  const fields = [
    ["gameplay", "Gameplay", "Опишіть геймплей"],
    ["story", "Story", "Опишіть сюжет"],
    ["design", "Design/Graphics", "Опишіть дизайн і графіку"],
    ["music", "Music", "Опишіть музику"],
  ];

  return (
    <div className={styles["rating-editor"]}>
      <label htmlFor="profileOverallScore">Загальна оцінка</label>
      <input
        id="profileOverallScore"
        type="number"
        min="1"
        max="10"
        value={form.overall}
        onChange={(event) => onOverallChange(event.target.value)}
      />
      {error && <p className={styles["rating-editor-error"]}>{error}</p>}
      {fields.map(([name, label, placeholder]) => (
        <div className={styles["rating-editor-field"]} key={name}>
          <label htmlFor={`profile-${name}-score`}>{label}</label>
          <input
            id={`profile-${name}-score`}
            type="number"
            min="1"
            max="10"
            value={form.scores[name]}
            onChange={(event) => onScoreChange(name, event.target.value)}
          />
          <textarea
            value={form.reviews[name]}
            onChange={(event) => onReviewChange(name, event.target.value)}
            placeholder={placeholder}
            maxLength="1000"
          />
        </div>
      ))}
      <div className={styles["rating-editor-actions"]}>
        <button type="button" className={styles["save-rating-button"]} onClick={onSave}>
          Зберегти
        </button>
        <button type="button" className={styles["cancel-rating-button"]} onClick={onCancel}>
          Скасувати
        </button>
      </div>
    </div>
  );
}

export default ProfilePage;
