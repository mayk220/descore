import { useEffect, useState } from "react";
import Header from "../components/Header";
import AccountModal from "../components/AccountModal";
import GameCard from "../components/GameCard";
import EditorialCard from "../components/EditorialCard";
import { useApi } from "../hooks/useApi";
import { gameSlug } from "../utils/gameSlug";
import styles from "../styles/MainPage.module.css";

const games = [
  {
    id: "MGS",
    title: "Metal Gear Solid Delta: Snake Eater",
    image:
      "https://www.gaming.net/wp-content/uploads/2023/05/metal-gear-solid-delta-snake-eater-remake-edition-pc-game-cover.jpg",
    alt: "Metal gear",
    genre: "action-adventure",
    score: 78,
    link: `/game/${gameSlug("Metal Gear Solid Delta: Snake Eater")}`,
  },
  {
    id: "dying_light",
    title: "Dying Light: The Beast",
    image:
      "https://freakelitex.com/wp-content/uploads/2025/09/Dying-Light-The-Beast-ya-disponible.webp",
    alt: "Dying light DLC",
    genre: "Survival Horror",
    score: 86,
    link: `/game/${gameSlug("Dying Light: The Beast")}`,
  },
  {
    id: "silksong",
    title: "Hollow Knight: Silksong",
    image:
      "https://static0.gamerantimages.com/wordpress/wp-content/uploads/wm/2025/02/hollow-knight-silksong-hornet-trailer.jpg",
    alt: "Silksong",
    genre: "Metroidvania",
    score: 100,
    link: `/game/${gameSlug("Hollow Knight: Silksong")}`,
  },
  {
    id: "BF6",
    title: "Battlefield 6",
    image: "https://www.thesouthafrican.com/wp-content/uploads/2020/11/e75cf647-battlefield-6.jpg",
    alt: "BF6",
    genre: "FP shooter",
    score: 100,
    link: `/game/${gameSlug("Battlefield 6")}`,
  },
];

const fallbackEditorials = [
  {
    id: "skyrim-autoleveling",
    title: "Why people hate autoleveling",
    subtitle: "Skyrim autoleveling",
    image: "https://cdn.cloudflare.steamstatic.com/steam/apps/489830/header.jpg",
  },
  {
    id: "old-games",
    title: "BEST games before 2000",
    subtitle: "Old games",
    image: "https://static1.thegamerimages.com/wordpress/wp-content/uploads/2023/06/the-best-2000s-games-that-aged-well.jpg",
  },
  {
    id: "ubisoft",
    title: "Best 5 UBISOFT games",
    subtitle: "Ubisoft",
    image: "https://tse2.mm.bing.net/th/id/OIP.KEzW61eoYwMgQ_ZyjqtPMAHaDt?rs=1&pid=ImgDetMain&o=7&rm=3",
  },
  {
    id: "final-fantasy",
    title: "Final Fantasy Roundup: Every FF Game Ranked",
    subtitle: "Final Fantasy",
    image: "https://i.ytimg.com/vi/bq9SrCW9wJY/maxresdefault.jpg",
  },
  {
    id: "goty-2025",
    title: "Game Of The Year 2025",
    subtitle: "Game of the Year 2025",
    image: "https://static.wixstatic.com/media/52610a_d9d849e8afae400db9088a4e71e5a852~mv2.png/v1/fill/w_980,h_551,al_c,q_90,usm_0.66_1.00_0.01,enc_auto/52610a_d9d849e8afae400db9088a4e71e5a852~mv2.png",
  },
  {
    id: "silksong-vs-hollow-knight",
    title: "Silksong vs Hollow Knight",
    subtitle: "Silksong vs Hollow Knight",
    image: "https://static1.srcdn.com/wordpress/wp-content/uploads/2025/04/hollow-knight-art-silksong-gameplay.jpg",
  },
];

function MainPage() {
  const { request } = useApi();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editorials, setEditorials] = useState(fallbackEditorials);
  const [accountMode, setAccountMode] = useState("register");
  const [isRegistered, setIsRegistered] = useState(
    () => Boolean(localStorage.getItem("userName") && localStorage.getItem("descoreToken")),
  );

  useEffect(() => {
    if (!import.meta.env.VITE_API_URL) return;

    request("/editorials") // get
      .then(setEditorials)
      .catch(() => {});
  }, [request]);

  return (
    <>
      <Header
        isRegistered={isRegistered}
        onRegisterClick={() => {
          setAccountMode("register");
          setIsModalOpen(true);
        }}
        onLoggedOut={() => setIsRegistered(false)}
      />
      <AccountModal
        key={accountMode}
        isOpen={isModalOpen}
        mode={accountMode}
        onClose={() => setIsModalOpen(false)}
        onRegistered={() => setIsRegistered(true)}
      />

      <div className={styles.section}>
        <h2>Новинки</h2>
        <div className={styles["games-grid"]}>
          {games.map((game) => (
            <GameCard game={game} key={game.id} />
          ))}
        </div>
      </div>

      <div className={styles.section}>
        <h2>Цікавинки</h2>
        <div className={styles["editorial-grid"]}>
          {editorials.map((editorial) => (
            <EditorialCard editorial={editorial} key={editorial.id} />
          ))}
        </div>
      </div>
    </>
  );
}

export default MainPage;
