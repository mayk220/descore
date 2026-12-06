import { Link } from "react-router-dom";
import styles from "./GameCard.module.css";

function GameCard({ game }) {
  const scoreClass = game.score >= 90 ? "acclaim" : "favorable";
  const content = (
    <>
      <div id={game.id} className={styles.title}>
        {game.title}
        <img src={game.image} alt={game.alt} />
      </div>
      <div className={styles.genre}>Genre: {game.genre}</div>
      <div
        className={`${styles.score} ${styles[scoreClass]}`}
        data-score={game.score}
      />
    </>
  );

  if (game.link) {
    return (
      <Link
        to={game.link}
        className={styles.card}
        data-score={game.score}
        style={{ textDecoration: "none", color: "inherit" }}
      >
        {content}
      </Link>
    );
  }

  return (
    <div className={styles.card} data-score={game.score}>
      {content}
    </div>
  );
}

export default GameCard;
