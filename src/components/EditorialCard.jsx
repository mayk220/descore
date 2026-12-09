import { Link } from "react-router-dom";
import styles from "./EditorialCard.module.css";

function EditorialCard({ editorial }) {
  return (
    <Link
      to={`/editorial/${editorial.id}`}
      className={styles.card}
      style={{ textDecoration: "none", color: "inherit" }}
    >
      <img src={editorial.image} alt={editorial.subtitle} />
      <div className={styles.title}>{editorial.title}</div>
    </Link>
  );
}

export default EditorialCard;
