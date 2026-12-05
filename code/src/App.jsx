// App.jsx — Root component: screen routing, story loading, autosave/continue

import { useState, useCallback, useEffect } from "react";
import Background from "./components/Background/Background.jsx";
import Intro from "./components/Intro/Intro.jsx";
import TitleScreen from "./components/TitleScreen/TitleScreen.jsx";
import SettingsScreen from "./components/SettingsScreen/SettingsScreen.jsx";
import CreditsScreen from "./components/CreditsScreen/CreditsScreen.jsx";
import GameScreen from "./components/GameScreen/GameScreen.jsx";
import SavesPanel from "./components/SavesPanel/SavesPanel.jsx";
import { setAudioSettings } from "./components/audio.js";
import { loadGame, listSaves, deleteSave, loadSettings, saveSettings } from "./db.js";
import { buildStory } from "./engine.js";
import "./App.css";

// hints: the puzzles' hints after wrong attempts (setting "Suggerimenti")
const DEFAULT_SETTINGS = { volume: 70, sfx: true, textSpeed: 1, hints: true };

// BASE_URL follows Vite's `base` option, so the story still loads if the app
// is served from a sub-path (or from a Capacitor webview).
const STORY_URL = `${import.meta.env.BASE_URL}story.json`;

export default function App() {
  // The app opens on the intro (logo, cards), then the main menu.
  // "?nointro" in the address skips it (story graph, browser tests).
  const [screen,     setScreen]     = useState(() =>
    new URLSearchParams(window.location.search).has("nointro") ? "menu" : "intro",
  );
  const [settings,   setSettings]   = useState(DEFAULT_SETTINGS);
  const [story,      setStory]      = useState(null);
  const [storyError, setStoryError] = useState(null);
  const [bgTheme,    setBgTheme]    = useState("title");
  const [save,       setSave]       = useState(null); // autosave record
  const [hasSlots,   setHasSlots]   = useState(false); // any manual save?
  const [resume,     setResume]     = useState(null); // record the game starts from

  // Settings saved in IndexedDB (DB v3). Merged over the defaults, so a
  // setting added in a later version still gets a value.
  useEffect(() => {
    loadSettings()
      .then((saved) => saved && setSettings({ ...DEFAULT_SETTINGS, ...saved }))
      .catch(() => {});
  }, []);

  const changeSettings = (next) => {
    setSettings(next);
    saveSettings(next).catch(console.error);
  };

  // Load and index story.json
  useEffect(() => {
    fetch(STORY_URL)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((raw) => setStory(buildStory(raw)))
      .catch((e) => {
        console.error("Failed to load story.json:", e);
        setStoryError(e.message);
      });
  }, []);

  // Keep the audio module in sync with the user's settings
  useEffect(() => {
    setAudioSettings(settings);
  }, [settings]);

  // Re-read the autosave every time we land on the main menu, so "Continua"
  // reflects the progress made in the game session that just ended.
  useEffect(() => {
    if (screen !== "menu") return;
    let cancelled = false;
    loadGame("autosave")
      .then((record) => {
        if (!cancelled) setSave(record?.nodeId ? record : null);
      })
      .catch(() => {
        if (!cancelled) setSave(null);
      });
    listSaves()
      .then((all) => {
        if (!cancelled) setHasSlots(all.some((r) => r.slot !== "autosave"));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [screen]);

  // A save is resumable only if its node still exists in the current story
  // (the story can change between deploys) and it's past the first node.
  const canContinue =
    !!story && !!save && story.nodes.has(save.nodeId) && save.nodeId !== story.start;

  const handleThemeChange = useCallback((theme) => setBgTheme(theme), []);

  const showMenu = useCallback(() => setScreen("menu"), []);

  const goToMenu = useCallback(() => {
    setBgTheme("title");
    setScreen("menu");
  }, []);

  // New game: only the autosave goes; manual save slots are kept.
  const startNewGame = () => {
    deleteSave("autosave").catch(() => {});
    setSave(null);
    setResume(null);
    setScreen("game");
  };

  // Resume from the autosave ("Continua") or from a manual slot ("Carica")
  const resumeFrom = (record) => {
    setResume(record);
    setScreen("game-continue");
  };

  const inGame = screen === "game" || screen === "game-continue";
  const resuming =
    screen === "game-continue" && !!story && !!resume && story.nodes.has(resume.nodeId);

  return (
    <div className="app">
      <Background theme={bgTheme} />

      {screen === "intro" && <Intro onDone={showMenu} />}

      {screen === "menu" && (
        <TitleScreen
          hasSave={canContinue}
          hasSlots={hasSlots && !!story}
          onStart={startNewGame}
          onContinue={() => resumeFrom(save)}
          onLoad={() => setScreen("load")}
          onSettings={() => setScreen("settings")}
          onCredits={() => setScreen("credits")}
        />
      )}

      {/* Load a manual save from the title screen (load only, no saving) */}
      {screen === "load" && (
        <SavesPanel
          story={story}
          current={null}
          onLoad={resumeFrom}
          onClose={() => setScreen("menu")}
        />
      )}

      {screen === "settings" && (
        <SettingsScreen
          settings={settings}
          onSave={changeSettings}
          onBack={() => setScreen("menu")}
        />
      )}

      {screen === "credits" && (
        <CreditsScreen onBack={() => setScreen("menu")} />
      )}

      {inGame && story && (
        <GameScreen
          key={screen} // remount on new game vs continue
          story={story}
          settings={settings}
          onMenu={goToMenu}
          onThemeChange={handleThemeChange}
          initialNodeId={resuming ? resume.nodeId : undefined}
          initialState={
            resuming
              ? { inventory: resume.inventory ?? [], flags: resume.flags ?? [] }
              : undefined
          }
        />
      )}

      {inGame && !story && (
        <div className="app__loading">
          {storyError ? `Impossibile caricare la storia (${storyError})` : "Caricamento..."}
        </div>
      )}
    </div>
  );
}
