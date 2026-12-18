import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApi } from "../hooks/useApi";
import { gameSlug } from "../utils/gameSlug";
import styles from "./Header.module.css";

const isApiConfigured = Boolean(import.meta.env.VITE_API_URL);

function Header({ isRegistered, onRegisterClick, onLoggedOut }) {
  const { request } = useApi();
  const searchInputRef = useRef(null);
  const searchRequestId = useRef(0);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [games, setGames] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const query = searchQuery.trim();
    const requestId = ++searchRequestId.current;

    if (!query) return undefined;

    const timeoutId = setTimeout(() => {
      if (!isApiConfigured) {
        setSearchError("Пошук недоступний: API не налаштовано.");
        setIsSearchLoading(false);
        return;
      }

      request(`/games?search=${encodeURIComponent(query)}&limit=8`)
        .then((results) => {
          if (searchRequestId.current === requestId) setGames(results);
        })
        .catch((error) => {
          if (searchRequestId.current === requestId) {
            setSearchError(error.message || "Не вдалося знайти ігри.");
            console.error("Не вдалося знайти ігри", error);
          }
        })
        .finally(() => {
          if (searchRequestId.current === requestId) setIsSearchLoading(false);
        });
    }, 250);

    return () => {
      clearTimeout(timeoutId);
      if (searchRequestId.current === requestId) searchRequestId.current += 1;
    };
  }, [request, searchQuery]);

  const matchingGames = games;

  function focusSearch() {
    searchInputRef.current?.focus();
  }

  function openGame(game) {
    setSearchQuery("");
    setGames([]);
    setSearchError("");
    setIsSearchLoading(false);
    setIsSearchOpen(false);
    navigate(`/game/${gameSlug(game.title)}`);
  }

  function updateSearchQuery(query) {
    setSearchQuery(query);
    setGames([]);
    setSearchError("");
    setIsSearchLoading(Boolean(query.trim()));
    setIsSearchOpen(true);
  }

  function handleSearchKeyDown(event) {
    if (event.key === "Escape") {
      setIsSearchOpen(false);
    } else if (event.key === "Enter" && matchingGames[0]) {
      event.preventDefault();
      openGame(matchingGames[0]);
    }
  }

  function openProfile() {
    navigate("/profile");
  }

  function openRatings() {
    navigate("/profile?view=ratings");
  }

  function logout() {
    localStorage.removeItem("descoreUser");
    localStorage.removeItem("userName");
    localStorage.removeItem("userEmail");
    localStorage.removeItem("descoreToken");
    setIsProfileMenuOpen(false);
    onLoggedOut?.();
  }

  return (
    <header>
      <div className={styles["search-bar"]}>
        <div className={styles["left-icons"]}>
          <Link to="/main" className={styles["logo"]} aria-label="Головна сторінка">
            ds
          </Link>
        </div>
        <div
          className={styles["search-container"]}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              setIsSearchOpen(false);
            }
          }}
        >
          <input
            ref={searchInputRef}
            type="search"
            placeholder="Search"
            aria-label="Пошук ігор"
            aria-expanded={isSearchOpen && Boolean(searchQuery.trim())}
            aria-controls="game-search-results"
            className={styles["search-input"]}
            value={searchQuery}
            onChange={(event) => updateSearchQuery(event.target.value)}
            onFocus={() => setIsSearchOpen(true)}
            onKeyDown={handleSearchKeyDown}
          />
          {isSearchOpen && searchQuery.trim() && (
            <div
              id="game-search-results"
              className={styles["search-results"]}
              role="listbox"
              aria-label="Результати пошуку ігор"
            >
              {isSearchLoading ? (
                <p className={styles["search-message"]}>Завантаження каталогу…</p>
              ) : searchError ? (
                <p className={styles["search-message"]} role="alert">
                  {searchError}
                </p>
              ) : matchingGames.length ? (
                matchingGames.map((game) => (
                  <button
                    type="button"
                    role="option"
                    aria-selected="false"
                    className={styles["search-result"]}
                    key={game.id}
                    onClick={() => openGame(game)}
                  >
                    <img src={game.image} alt="" />
                    <span>{game.title}</span>
                  </button>
                ))
              ) : (
                <p className={styles["search-message"]}>Ігор не знайдено</p>
              )}
            </div>
          )}
        </div>
        <div className={styles["right-icons"]}>
          <i
            className={`${styles["search-icon"]} fa-solid fa-magnifying-glass`}
            onClick={focusSearch}
          ></i>
          {isRegistered ? (
            <div
              className={`${styles["profile-menu"]} ${isProfileMenuOpen ? styles["is-open"] : ""}`}
              onMouseEnter={() => setIsProfileMenuOpen(true)}
              onMouseLeave={() => setIsProfileMenuOpen(false)}
            >
              <button type="button" className={styles["profile-trigger"]} aria-label="Меню профілю">
                <i className={`${styles["profile-icon"]} fa-solid fa-circle-user`}></i>
              </button>
              <div className={styles["profile-menu-items"]}>
                <button type="button" onClick={openProfile}>
                  Зайти на профіль
                </button>
                <button type="button" onClick={openRatings}>
                  Зайти на оцінки ігор
                </button>
                <button type="button" onClick={logout}>
                  Вихід
                </button>
              </div>
            </div>
          ) : (
            <>
              <button type="button" className={styles["register-btn"]} onClick={onRegisterClick}>
                Реєстрація
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
