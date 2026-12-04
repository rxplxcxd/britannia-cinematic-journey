# BRITANNIA – A CINEMATIC JOURNEY
## Produktionsplan für die Umsetzung mit Lovable

Stand: 4. Dezember 2026 · Grundlage: „Master Development Directive“ (2.297 Zeilen) + Prototyp-Briefing

---

## 1. Kurzfazit

Das Konzept lässt sich hier fast vollständig umsetzen. Folgendes ist bereits getestet:

| Baustein | Status |
|---|---|
| Blender 5.3 (headless, per Python gesteuert) | ✅ läuft in meiner Sandbox, GLB-Export und Cycles-Render getestet |
| React + TypeScript + Vite + Three.js + GSAP | ✅ Standard-Stack im Lovable-Projekt |
| GitHub-Repo und Asset-Transfer | ✅ deine GitHub-Verbindung ist aktiv, Git-Sync richtest du einmal im Editor ein |
| Recherche (Fakten, Quellen, Lizenzen) | ✅ Websuche und Seitenabruf hier im Chat |
| Rede, Cheat-Sheet, Handout, 10-Wörter-Karte | ✅ als Dateien im Repo + Handout zusätzlich als PDF |

Drei Punkte weichen vom Original ab (Details in Abschnitt 6): Offline-Betrieb, archivierte Fotos und die Qualität skriptbasierter Innenräume.

---

## 2. Arbeitsteilung: Was wo passiert

**Hier im Chat (Sandbox):**
- Historische Recherche und Quellenregister
- Faktencheck und Feinschliff der Rede, Timing-Berechnung
- Blender-Produktion: Schiff, Bullauge, Werft, Blueprint, Innenräume, Uhr, Leith-Kulisse
- Vorschau-Renderings jedes Assets zur Freigabe durch dich
- Asset-Beschaffung mit Lizenzprüfung (Texturen, Sounds, Schriften, Kartendaten)
- Übertragung aller Assets + Blender-Skripte ins GitHub-Repo

**Im Lovable-Projekt (Builder):**
- App-Architektur, alle 8 Szenen, Shader, Transitions, Kamera, Cue-System
- Presenter-Modus, Debug-Panel, Qualitätsprofile
- Screenshots und Prüfung jedes Gates, Verbesserungsschleifen
- GitHub-Pages-Workflow

**Brücke:** GitHub-Repo `britannia-cinematic-presentation`. Ich lege Assets in `public/models`, `public/textures`, `public/audio` ab, Lovable synchronisiert automatisch.

---

## 3. Kostenlose Asset-Quellen (alle frei verwendbar)

| Bedarf | Quelle | Lizenz |
|---|---|---|
| 3D-Modellierung | Blender (eigene Skripte) | eigene Assets |
| PBR-Texturen (Stahl, Holz, Teak, Messing, Farbe) | ambientCG, Poly Haven | CC0 |
| HDRIs (Himmel, Hafen, Sturm) | Poly Haven | CC0 |
| Möbel, Requisiten als Basis | Poly Haven Models | CC0 |
| Weltkarte, Küstenlinien | Natural Earth | Public Domain |
| Sounds (Meer, Möwen, Werft, Uhr, Sturm) | Freesound (nur CC0-Filter), Sonniss GDC Bundles | CC0 / lizenzfrei |
| Schriften | z. B. Cormorant Garamond + Inter (lokal eingebunden) | SIL OFL |
| Historische Fotos | Wikimedia Commons, IWM, UK Government (OGL) | einzeln geprüft, siehe 6.2 |

Jedes Asset kommt in `docs/ASSET_LICENSES.md` (Name, Quelle, Lizenz, Attribution, Pfad).

---

## 4. Asset-Produktion in Blender

Alle Modelle entstehen als Python-Skripte unter `/blender` im Repo. Damit ist jedes Asset reproduzierbar und lässt sich gezielt verbessern.

**4.1 Die Britannia (Master-Asset)**
- Ein gemeinsames Koordinatensystem: 1 Einheit = 1 m, Bug zeigt +Z, Wasserlinie y = 0
- Rumpf aus Spantquerschnitten geloftet, angelehnt an öffentliche Risse und Fotos (Länge rund 126 m)
- Modular und einzeln ansprechbar: Rumpf, Decks, Aufbauten, Brücke, Schornstein, Masten, Reling, Boote, Fenster, Bullaugen, Propeller
- Lackierung: Navy-Rumpf, Goldstreifen, rotes Unterwasserschiff, weiße Aufbauten, cremefarbener Schornstein
- Benannte Anker-Objekte (Empties) für Kamera: `ANCHOR_porthole_01`, `ANCHOR_hull_track`, `ANCHOR_deck_entry`, `ANCHOR_interior_door` usw.
- Zwei Detailstufen (High/Performance), Draco- oder Meshopt-Kompression
- Für Szene 02 zusätzlich: Bauteile in Montage-Reihenfolge (Kiel, Spanten, Platten, Decks, Aufbauten, Details) plus Wireframe-/Blueprint-Varianten

**4.2 Weitere Assets**
| Asset | Szene | Umsetzung |
|---|---|---|
| Bullauge mit Messingrahmen, Glas | 01 | Blender; Glasbrechung und Spiegelung als Shader in Three.js |
| Werft Clydebank (Helling, Kräne, Hallen, Tore) | 02 | Blender, stimmungsvoll und schlank |
| Historischer Konstruktionsplan | 02 | eigene SVG/Textur, generiert aus der Rumpfgeometrie (passt dadurch exakt zum Modell) |
| State Drawing Room, State Dining Room | 03 | Blender + CC0-Möbel, nach Referenzfotos |
| Korridor, Crew-Bereich, Maschinenraum, Brücke | 03 | Blender, reduziert |
| Wiederkehrende Uhr | 03, 06 | Blender, Zeiger separat animierbar |
| Navigationskarte / Kartentisch | 03→04 | Blender + Natural-Earth-Textur |
| Küste Aden (stilisiert) | 05 | Blender-Silhouetten + Three.js-Wetter |
| Leith / Ocean Terminal (stilisiert) | 07 | Blender-Blöcke + Fotostimmung |

Vor jedem Einbau bekommst du Renderings aus mehreren Blickwinkeln.

---

## 5. Produktionsphasen mit Prüfpunkten

Ich empfehle, nach jedem Prüfpunkt kurz anzuhalten. Das widerspricht dem „Nicht anhalten“ im Original, schützt aber dein Credit-Budget vor teuren Fehlentwicklungen.

| Phase | Inhalt | Wo | Prüfpunkt für dich |
|---|---|---|---|
| **A – Recherche** (Gate 1) | Quellenregister, Faktencheck aller Zahlen, Referenzbibliothek, Fotolizenzen, Storyboard-Feinschliff | Chat | Faktenliste + Referenzen |
| **B – Fundament** (Gate 3) | Projekt anlegen, Architektur (13 Module), Szenen-Manager, Cue-System aus `cues.json`, Ozean, Nebel, Kamera, Qualitätsprofile, Platzhalter-Schiff | Builder | Ozean-Szene mit funktionierender Steuerung |
| **C – Schiff** (Gate 2) | Britannia in Blender, Renderings, Einbau | Chat → Builder | Renderings + Schiff im Ozean |
| **D – Signatur-Prototyp** (Gate 4) | Szene 01 + 02 komplett: Bullaugen-Portal, Werft, Blueprint-zu-Schiff | beides | **Großer Go/No-Go-Punkt** |
| **E – Vollproduktion** (Gate 5) | Szenen 03–08, Innenräume, Uhr, Karte, Aden, Archivfoto-Übergang, Leith, Finale | beides | Komplett-Durchlauf |
| **F – Feinschliff** (Gate 6) | Licht, Wasser, Übergänge, Sound, Ambient-Animationen | Builder | Video-/Screenshot-Review |
| **G – Presenter + Dokumente** (Gates 7–8) | Presenter-Guide (H), Debug-Panel, Rede, Timing, Cheat-Sheet, Handout, 10-Wörter-Karte, Aussprachehilfe | beides | Probe mit Stoppuhr |
| **H – QA + Deployment** (Gates 9–10) | Alle Cues testen, Performance-Modus, GitHub Pages, Offline-Paket | Builder | Live-URL + Generalprobe |

**Projektstruktur (Auszug):**
```
src/
  core/        SceneManager, Timeline, Transitions, AssetLoader, Quality, Debug
  presenter/   CueController, Keyboard/Mouse, PresenterGuide
  world/       Ocean, Sky, Fog, Particles, Weather, Lighting
  ship/        BritanniaLoader, Anchors, Assembly
  scenes/      S01_PalaceAppears … S08_Legacy
  transitions/ Porthole, BlueprintToShip, MapZoom, ToAden, ClockToPhoto …
  config/      cues.json, scenes.json
public/models | textures | audio | images
blender/       Skripte für alle Assets
docs/          SOURCES.md, ASSET_LICENSES.md, SPEECH.md, CHEAT_SHEET.md,
               HANDOUT.md, NOTE_CARD.md, PRONUNCIATION.md, TIMING.md
```

---

## 6. Ehrliche Abweichungen und Risiken

**6.1 Offline-Betrieb.** Die Seite läuft auf GitHub Pages bzw. Lovable-Hosting und braucht beim ersten Laden Internet. Lösung: Ich baue die App als installierbare PWA, die alle Assets lokal zwischenspeichert. Nach einmaligem Öffnen läuft sie ohne Netz. Zusätzlich gibt es eine Anleitung, den Build lokal zu starten.

**6.2 Archivfoto (Szene 06 → 07).** Fotos von der Außerdienststellung 1997 sind fast immer urheberrechtlich geschützt (Agenturen). Für einen Schulvortrag ist die Nutzung meist unkritisch, für ein öffentliches GitHub-Repo nicht. Optionen: (a) frei lizenziertes Foto finden, falls vorhanden, (b) Foto nur lokal einbinden und nicht ins öffentliche Repo legen, (c) das Repo privat halten. Das kläre ich in Phase A.

**6.3 Innenräume.** Skriptbasierte Innenräume werden stimmig und wiedererkennbar, aber nicht auf dem Niveau eines Profis, der wochenlang von Hand modelliert. Der State Drawing Room und die Uhr bekommen die meiste Sorgfalt, Maschinenraum und Crew-Bereich bleiben bewusst reduziert.

**6.4 Szene 05, Formulierung im Briefing.** Dort steht „Do depict bloody, creepy water“, mitten zwischen lauter „Do not“-Regeln und neben der Vorgabe „dramatic but respectful“. Ich vermute einen Tippfehler („Do not depict“). Für einen Schulvortrag über eine humanitäre Evakuierung empfehle ich dunkles, entsättigtes, aufgewühltes Wasser ohne Blut.

**6.5 Fakten.** Alle Zahlen aus der Rede (u. a. 1 Mio. Seemeilen, 600+ Häfen, 135 Länder, 968 Besuche, Aden-Zahlen, 15:01 Uhr, 5. Mai 1998, 19. Oktober 1998) prüfe ich in Phase A gegen offizielle Quellen und dokumentiere jede Korrektur.

**6.6 Credits.** Der Chat zieht zuerst aus dem täglichen Gratis-Kontingent, danach aus deinen Credits. Der Builder verbraucht normale Credits. Eine seriöse Gesamtschätzung ist vorab nicht möglich, die Prüfpunkte halten das kontrollierbar.

**6.7 Sandbox.** Meine Sandbox wird nach ca. 30 Minuten Inaktivität gelöscht. Deshalb landen alle Skripte und Ergebnisse sofort im Repo.

---

## 7. Nächste Schritte

1. Freigabe dieses Plans (und Antwort zu 6.4).
2. Ich starte Phase A (Recherche) hier im Chat.
3. Parallel lege ich das Lovable-Projekt an (Phase B).
4. Du verbindest einmalig GitHub im Projekt-Editor (Repo-Name `britannia-cinematic-presentation`).
5. Danach Blender-Produktion des Schiffs (Phase C).
