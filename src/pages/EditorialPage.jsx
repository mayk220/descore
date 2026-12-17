import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Header from "../components/Header";
import AccountModal from "../components/AccountModal";
import { useApi } from "../hooks/useApi";
import styles from "../styles/EditorialPage.module.css";

function EditorialPage() {
  const { editorialId } = useParams();
  const { request } = useApi();
  const [editorial, setEditorial] = useState(null);
  const [error, setError] = useState("");
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [accountMode, setAccountMode] = useState("register");
  const [isRegistered, setIsRegistered] = useState(
    () => Boolean(localStorage.getItem("userName") && localStorage.getItem("descoreToken")),
  );

  useEffect(() => {
    if (!import.meta.env.VITE_API_URL) return;

    request(`/editorials/${editorialId}`) // get
      .then(setEditorial)
      .catch((requestError) => setError(requestError.message));
  }, [editorialId, request]);

  return (
    <div className={styles.page}>
      <Header
        isRegistered={isRegistered}
        onRegisterClick={() => {
          setAccountMode("register");
          setIsAccountOpen(true);
        }}
        onLoggedOut={() => setIsRegistered(false)}
        onProfileClick={() => {}}
        onLogoClick={() => {}}
      />
      <AccountModal
        key={accountMode}
        isOpen={isAccountOpen}
        mode={accountMode}
        onClose={() => setIsAccountOpen(false)}
        onRegistered={() => setIsRegistered(true)}
      />

      <main className={styles.content}>
        {error && <p className={styles.error}>{error}</p>}
        {editorial && (
          <article>
            <Link to="/main" className={styles.backLink}>
              ← До цікавинок
            </Link>
            <header className={styles.articleHeader}>
              <p className={styles.subtitle}>{editorial.subtitle}</p>
              <h1>{editorial.title}</h1>
              <p className={styles.meta}>
                <span>{editorial.author || "Редакція Descore"}</span>
                <span>{editorial.date || "6 грудня 2026"}</span>
              </p>
            </header>
            <img
              className={styles.cover}
              src={editorial.image}
              alt={editorial.subtitle}
            />
            <div className={styles.text}>
              {(Array.isArray(editorial.paragraphs)
                ? editorial.paragraphs
                : String(editorial.content).split(/\n+/).filter(Boolean)
              ).map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>
          </article>
        )}
      </main>
    </div>
  );
}

export default EditorialPage;
