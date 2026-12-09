import { DataConnection } from "./components/DataConnection";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.tsx";
import AdminApp from "./admin/AdminApp.tsx";

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Service worker registration skipped if unsupported
    });
  });
}

const isAdminRoute = window.location.pathname.startsWith("/admin");

createRoot(document.getElementById("root")!).render(
  <StrictMode><DataConnection>{isAdminRoute ? <AdminApp /> : <App />}</DataConnection></StrictMode>
);
