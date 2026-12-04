Answer in german please: We are starting a serious cinematic 3D presentation project called:

BRITANNIA – A CINEMATIC JOURNEY.

Before building the entire project, I want to establish a technically excellent proof of concept.

IMPORTANT: Do not create a generic landing page or a conventional slide presentation.

I want a full-screen interactive 3D cinematic environment using:

* React
* TypeScript
* Three.js
* GSAP
* Vite

Use npm packages where appropriate. These are recommended but if you find something better use this instead.

First objective: The Britannia prototype

Create a genuinely three-dimensional, historically inspired model of the Royal Yacht Britannia.

For this prototype, use procedural Three.js geometry to construct a recognizable ship.

The model should include:

* A detailed hull.
* Bow and stern.
* Decks.
* White superstructure.
* Cream-colored funnel.
* Masts.
* Railings.
* Windows.
* Portholes.
* A dark navy hull with an appropriate gold stripe and red lower section.
* really accurate details.

Do not use a flat image as the ship model.

The ship must consist of actual 3D geometry.

Environment

Create a cinematic ocean environment with:

* Animated water shader.
* Subtle waves.
* Reflections.
* Deep navy atmosphere.
* Volumetric-looking fog.
* Distant environmental particles.
* Cinematic lighting.

The environment should feel deep and spatial.

Camera

Use GSAP to create a smooth cinematic camera movement.

Start with a wide view of the ocean.

Gradually reveal the ship through atmospheric fog.

Move the camera towards the vessel.

Perform a beautiful tracking shot along the hull.

Approach a porthole.

Porthole test

Build a convincing three-dimensional porthole.

The viewer must see a spatially convincing shipyard environment through the glass.

Include appropriate glass reflections and depth.

Use the camera to approach and pass through the porthole.

The visual environment beyond the porthole must become the next scene.

Do not simulate this with a simple circular image overlay.

Navigation

Implement a basic presentation controller.

SPACE or ScreenTap advances to the next cue.

LEFT ARROW goes backwards.

Mouse click advances.

Prevent accidental multiple inputs.

Technical requirements

Keep the architecture modular.

Separate the 3D scene, ship model, ocean, camera controller, animation timeline and presentation controller.

Create a clean project structure suitable for expanding into eight cinematic chapters later.

Keep all important ship components reusable.

Optimize the rendering for ordinary laptops.

Provide a performance mode.

Avoid generating unnecessary AI images or videos during this first prototype.

GitHub

Connect this project to GitHub using the native Git sync integration.

Create a new private repository named:

britannia-cinematic-presentation

Do not overwrite or modify any unrelated repository.

Create a deployment-ready Vite configuration and prepare a GitHub Actions workflow for GitHub Pages.

Use a separate feature branch for development where practical.

Do not merge unfinished work into main.

First delivery

I want a working interactive browser prototype, not a static mockup.

Evaluate the actual 3D geometry and camera movement.

Identify visual weaknesses and improve them.

At the end, report:

1. Which 3D elements are real geometry.
2. Which animations actually work.
3. Whether the porthole transition works.
4. Whether GitHub synchronization is active.
5. Remaining technical limitations.
6. Approximate credit consumption.

Do not proceed to the full eight-scene production until the prototype has been implemented and inspected.