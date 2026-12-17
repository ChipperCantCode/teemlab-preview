# Image prompts for Dot

These are paintings for the two preview sites (TEEMLab and the BILD). Paste each prompt into Dot. When you have an image, save it with the **exact filename** shown and send it to Claude, or upload it into the repo's `assets/img/` folder. The page picks it up automatically: no code changes needed. Until an image exists, the site shows its drawn, animated version instead, so nothing ever looks broken.

**Rules for every image**
- No words, letters, logos or watermarks anywhere in the picture. The page puts the title on top.
- Keep the **middle** of each hero calm and fairly dark (sky, not detail), because the big title sits there.
- Save as **JPG**, quality about 80, under about 600 KB if Dot allows. Exact pixel size matters less than the **shape** (aspect ratio).
- Style for all of them, so they match: *painterly digital fantasy art, rich glowing color, soft volumetric light, fine detail at the edges, deep plum and magenta night sky with gold and ember highlights, cinematic, dreamlike but grounded in the real Sonoran / Colorado Desert of Anza-Borrego, California.*

---

## TEEMLab (teemlab-preview)

### 1. `hero-teemlab.jpg` — wide, 16:9 (2400 × 1350)
> Painterly digital fantasy art, wide 16:9 landscape. Dusk over the Anza-Borrego desert in Southern California. A huge golden sun is setting behind layered purple mountain ridges on the right third of the frame, sending a soft vertical pillar of light up into the sky. Above, the sky turns from ember orange at the horizon to deep plum and violet, with a glowing magenta nebula and thousands of fine stars emerging. A thin crescent moon hangs upper right. Flowering ocotillo plants with red-orange blossom tips frame the left and right edges in silhouette, like the sides of a stage. Tiny glowing pollen motes and fireflies drift in the air. The center of the image is open sky, calm and darker, with room for a large title. Rich colors: plum #22111f, magenta, ember orange, warm gold, cream. No text, no people, no buildings.

### 2. `hero-teemlab-tall.jpg` — tall, 9:16 (1080 × 1920), for phones
> Same scene as above, recomposed as a tall 9:16 phone wallpaper: the setting sun and mountains in the lower third, one ocotillo silhouette rising up the left edge, crescent moon and nebula in the top third, calm darker sky in the middle for a title. No text.

### 3. `arch-lab.jpg` — portrait, 3:4 (900 × 1200)
> Painterly fantasy art, portrait 3:4, to be shown inside a tall arched window. A single luminous seedling sprouting from dark desert soil at night, its roots glowing gold as they spread underground, two leaves catching warm light. Deep plum and violet starry sky behind. Centered subject, dark edges. No text.

### 4. `arch-organizations.jpg` — portrait, 3:4 (900 × 1200)
> Painterly fantasy art, portrait 3:4, for an arched frame. A glowing honeycomb of golden hexagon cells floating in a deep plum night sky, with tiny points of light (like bees or fireflies) moving between the cells and connecting them with faint threads of light, suggesting a superorganism working together. Centered subject, dark edges. No text.

### 5. `arch-bild.jpg` — portrait, 3:4 (900 × 1200)
> Painterly fantasy art, portrait 3:4, for an arched frame. A small adobe ranch house with one warm lit window in the Anza-Borrego desert at twilight, a tall ocotillo with red blossom tips beside it, purple mountains behind, the Milky Way rising overhead in a deep plum sky. Peaceful, inviting. No text.

---

## The BILD (borrego-institute-preview)

### 6. `hero-bild.jpg` — wide, 16:9 (2400 × 1350)
> Painterly digital fantasy art, wide 16:9 landscape. A protected dark-sky night over the Anza-Borrego desert, California. The Milky Way arches diagonally across a deep plum and violet sky, with glowing magenta and rose nebula clouds and countless fine stars. On a rocky ridge just right of center, the small silhouette of a Peninsular bighorn sheep ram with curled horns stands looking out. Layered dark purple mountain ridges below, a faint ember glow on the far horizon. Flowering ocotillo with red-orange tips frame the left and right edges in silhouette, and an ancient ironwood tree's dark shape on one side. Tiny glowing motes in the air. The center of the image is open sky, calm and darker, with room for a large title. No text, no people, no buildings.

### 7. `hero-bild-tall.jpg` — tall, 9:16 (1080 × 1920), for phones
> Same dark-sky scene as above, recomposed as a tall 9:16 phone wallpaper: Milky Way running diagonally through the top half, the bighorn ram silhouette on a ridge in the lower third, ocotillo up the left edge, calm darker sky in the middle for a title. No text.

---

## Where each one goes

| File | Site | Folder in the repo | Shows up |
|---|---|---|---|
| `hero-teemlab.jpg` | TEEMLab | `assets/img/` | Behind the big "Bring It to Life" title on computers |
| `hero-teemlab-tall.jpg` | TEEMLab | `assets/img/` | Same, on phones |
| `arch-lab.jpg` | TEEMLab | `assets/img/` | "Living Design Lab" arch |
| `arch-organizations.jpg` | TEEMLab | `assets/img/` | "Capacity Builder" arch |
| `arch-bild.jpg` | TEEMLab | `assets/img/` | "Through the BILD" arch |
| `hero-bild.jpg` | the BILD | `assets/img/` | Behind the big "Living Design" title on computers |
| `hero-bild-tall.jpg` | the BILD | `assets/img/` | Same, on phones |

The BILD's other arches already use Dr. Tamsin's real photos from her current site, which beat any AI art.

---

## Status (December 17)

All 7 images are in, made by Dot. One needs a redo:

- **`arch-organizations.jpg` (honeycomb): redo.** One cell shows a **saguaro**, which doesn't grow in Anza-Borrego. In California saguaros grow only in a few spots near the Colorado River. When you ask Dot again, add: *"No saguaro cactus. Use only Anza-Borrego plants: ocotillo, teddy-bear cholla, barrel cactus, brittlebush, desert lavender, sand verbena, dune evening primrose, smoke tree, desert ironwood."*
- Small notes, fine to keep: the tree in `hero-bild.jpg` looks more like an oak than a desert ironwood, which is gray-green and fine-leaved. In both TEEMLab sunsets the crescent moon sits high in the sky while the sun is setting, but a real evening crescent hangs low, near the sun. Ocotillo only bloom red in spring.
