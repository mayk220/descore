import { useOutletContext } from "react-router-dom";

export function useAppLayout() {
  const context = useOutletContext();
  return (
    context || {
      isRegistered: Boolean(localStorage.getItem("userName") && localStorage.getItem("descoreToken")),
    }
  );
}
