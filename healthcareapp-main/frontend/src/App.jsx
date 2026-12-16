import { useEffect, useState } from "react";
import Home from "./pages/Home";
import Nearby from "./pages/Nearby";
import Profile from "./pages/Profile";
import BottomNavigation from "./components/BottomNavigation";
import { HeartPulse, Sun, Moon } from "lucide-react";
import "./App.css";

function getInitialTheme() {
  const saved = localStorage.getItem("carebridge-theme");
  if (saved) return saved;
  return "system";
}

function App() {
  const [activeTab, setActiveTab] = useState("home");
  const [theme, setTheme] = useState(getInitialTheme);
  const [systemDark, setSystemDark] = useState(
    () => window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false
  );

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = (event) => setSystemDark(event.matches);
    media.addEventListener?.("change", update);
    return () => media.removeEventListener?.("change", update);
  }, []);

  useEffect(() => {
    localStorage.setItem("carebridge-theme", theme);
    const resolved = theme === "system" ? (systemDark ? "dark" : "light") : theme;
    document.documentElement.dataset.theme = resolved;
    document.documentElement.style.colorScheme = resolved;
  }, [theme, systemDark]);

  const resolvedTheme = theme === "system" ? (systemDark ? "dark" : "light") : theme;

  return (
    <div className="app-container">
      <header className="app-topbar">
        <button className="brand-lockup" onClick={() => setActiveTab("home")} aria-label="CareBridge home">
          <span className="brand-symbol"><HeartPulse size={19} /></span>
          <span>carebridge<span className="brand-period">.</span></span>
        </button>
        <div className="topbar-right">
          <span className="topbar-caption">YOUR HEALTH, CONNECTED</span>
          <span className="theme-indicator" aria-label={`${resolvedTheme} theme`}>
            {resolvedTheme === "dark" ? <Moon size={15}/> : <Sun size={15}/>}
          </span>
        </div>
      </header>

      <main className={`page-content page-${activeTab}`}>
        {activeTab === "home" && <Home />}
        {activeTab === "nearby" && <Nearby />}
        {activeTab === "profile" && (
          <Profile theme={theme} onThemeChange={setTheme} />
        )}
      </main>

      <BottomNavigation activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  );
}

export default App;
