import { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import AccountModal from "./AccountModal";
import Header from "./Header";

function AppLayout() {
  const [isRegistered, setIsRegistered] = useState(() =>
    Boolean(localStorage.getItem("userName") && localStorage.getItem("descoreToken")),
  );
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const navigate = useNavigate();

  function logOut() {
    setIsRegistered(false);
    navigate("/main", { replace: true });
  }

  return (
    <>
      <Header
        isRegistered={isRegistered}
        onRegisterClick={() => setIsAccountOpen(true)}
        onLoggedOut={logOut}
      />
      <AccountModal
        key={isAccountOpen ? "open" : "closed"}
        isOpen={isAccountOpen}
        onClose={() => setIsAccountOpen(false)}
        onRegistered={() => setIsRegistered(true)}
      />
      <Outlet context={{ isRegistered }} />
    </>
  );
}

export default AppLayout;
