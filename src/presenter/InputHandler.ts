import type { AudioEngine } from "../core/AudioEngine";
import type { CueController } from "./CueController";

export interface InputHandlerCallbacks {
  cueController: CueController;
  audio: AudioEngine;
  onToggleGuide: () => void;
  onToggleDebug: () => void;
  onToggleMute: () => void;
  onEscape: () => void;
  onInteraction: () => void;
  onTogglePause: () => void;
}

export function attachPresentationInputs(
  stageElement: HTMLElement,
  cb: InputHandlerCallbacks,
): () => void {
  const handleKeyDown = (e: KeyboardEvent) => {
    // Never hijack keystrokes inside inputs if any exist
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) {
      return;
    }

    if (e.repeat) return;

    cb.audio.unlock();
    cb.onInteraction();

    switch (e.code) {
      case "KeyP":
        e.preventDefault();
        cb.onTogglePause();
        break;
      case "Space":
      case "ArrowRight":
        e.preventDefault();
        cb.cueController.next();
        break;
      case "ArrowLeft":
        e.preventDefault();
        cb.cueController.prev();
        break;
      case "KeyB":
        e.preventDefault();
        cb.cueController.triggerSpecialCue();
        break;
      case "KeyH":
        e.preventDefault();
        cb.onToggleGuide();
        break;
      case "KeyD":
      case "Backquote":
        e.preventDefault();
        cb.onToggleDebug();
        break;
      case "KeyM":
        e.preventDefault();
        cb.onToggleMute();
        break;
      case "KeyR":
        e.preventDefault();
        cb.cueController.restartScene();
        break;
      case "KeyF":
        e.preventDefault();
        if (!document.fullscreenElement) {
          void document.documentElement.requestFullscreen?.().catch(() => undefined);
        } else {
          void document.exitFullscreen?.().catch(() => undefined);
        }
        break;
      case "Escape":
        cb.onEscape();
        break;
      default:
        break;
    }
  };

  const handlePointerUp = (e: PointerEvent) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("[data-ui-panel='true']")) return;
    cb.audio.unlock();
    cb.onInteraction();
    cb.cueController.next();
  };

  const handleVisibility = () => {
    cb.audio.handleVisibilityChange(document.hidden);
  };

  window.addEventListener("keydown", handleKeyDown, { passive: false });
  stageElement.addEventListener("pointerup", handlePointerUp);
  document.addEventListener("visibilitychange", handleVisibility);

  return () => {
    window.removeEventListener("keydown", handleKeyDown);
    stageElement.removeEventListener("pointerup", handlePointerUp);
    document.removeEventListener("visibilitychange", handleVisibility);
  };
}