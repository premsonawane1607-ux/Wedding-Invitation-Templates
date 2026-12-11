# Asset credits and licences

Every file listed below was downloaded into this project on 27 November 2026.
Paths are relative to the project root.

## Environment maps (CC0, Poly Haven)

| File | Source | Licence |
| --- | --- | --- |
| `public/assets/environments/golden_clouds_2k.hdr` | Poly Haven — *Wasteland Clouds (Pure Sky)*, https://polyhaven.com/a/wasteland_clouds_puresky | CC0 |

The same HDRI (tonemapped panorama) was cropped into `textures/cloud_1..4.png`
so the drifting cloud layers are photographed clouds from the exact same sky.

## PBR textures (CC0, Poly Haven)

| File | Source | Licence |
| --- | --- | --- |
| `textures/marble_diff.jpg`, `textures/marble_nor.jpg`, `textures/marble_arm.jpg` | Poly Haven — *Marble 01* | CC0 |
| `textures/palace_stone_diff.jpg`, `textures/palace_stone_nor.jpg` | Poly Haven — *Coral Fort Wall 02* (Indian fort masonry) | CC0 |
| `textures/wood_diff.jpg`, `textures/wood_nor.jpg`, `textures/wood_arm.jpg` | Poly Haven — *Dark Wood* | CC0 |
| `textures/teak_diff.jpg`, `textures/teak_nor.jpg` | Poly Haven — *Teak Veneer* | CC0 |


## Photography

| File | Photographer / source | Licence |
| --- | --- | --- |
| `images/palace_courtyard.jpg`, `images/palace_plate.jpg` | Harsh Vardhan Yadav, Orchha palace courtyard — https://unsplash.com/photos/URKcpnwa9YM | Unsplash License (free, commercial use) |
| `images/palace_facade.jpg` | Ishan Sharma, Jodhpur sandstone palace — https://unsplash.com/photos/4m6kNrQSLJQ | Unsplash License |
| `images/mandap.jpg`, `images/mandap_plate.jpg` | The Visionary Vows, Indian wedding mandap — https://www.pexels.com/photo/33417236/ | Pexels License (free, commercial use) |
| `images/wedding_stage.jpg` | BANU FILM ADS, Indian wedding stage — https://www.pexels.com/photo/14395559/ | Pexels License |
| `images/roses.jpg`, `textures/rose_albedo.jpg`, `textures/petal_sprite.png` | Natalie Kinnear, red and white roses — https://unsplash.com/photos/s0O9DCU3HC8 | Unsplash License |
| `images/rose_petals.jpg`, `textures/petal_albedo.jpg` | Zulfugar Karimov, rose petals — https://unsplash.com/photos/jSgi9C1j-qE | Unsplash License |
| `images/bride_bouquet.jpg` | Awesome Sauce Creative, Indian bridal bouquet — https://unsplash.com/photos/ZQJzMDWyqEI | Unsplash License |
| `images/bouquet_dark.jpg` | Nuwan Buddhika, red roses on black — https://unsplash.com/photos/Uv0utufEMls | Unsplash License |

Derived files (`palace_plate.jpg`, `mandap_plate.jpg`, `petal_sprite*.png`,
`cloud_*.png`, `rose_albedo.jpg`) are colour-graded crops of the photographs
above, made for this project.

## Cinematic experiences (added 27 November 2026)

Used by `templates/floral-romance.html`, `templates/modern-elegance.html` and
`templates/royal-mughal.html`.

| File | Source | Licence |
| --- | --- | --- |
| `environments/dawn_sky_1k.hdr` | Poly Haven, pure-sky HDRI (1k) — https://polyhaven.com/hdris/skies | CC0 |
| `environments/dusk_sky_1k.hdr` | Poly Haven, pure-sky HDRI (1k) — https://polyhaven.com/hdris/skies | CC0 |
| `environments/night_sky_1k.hdr` | Poly Haven, pure-sky HDRI (1k) — https://polyhaven.com/hdris/skies | CC0 |
| `textures/linen_diff.jpg` | Poly Haven, linen fabric (diffuse) — https://polyhaven.com/textures | CC0 |
| `textures/dark_stone_diff.jpg` | Poly Haven, dark stone (diffuse) — https://polyhaven.com/textures | CC0 |
| `images/floral_hall.jpg` | Unsplash — https://unsplash.com/photos/65mh04qlcBU | Unsplash License |
| `images/city_dusk.jpg` | Unsplash — https://unsplash.com/photos/ze5CxlC3Q3I | Unsplash License |
| `images/garden_ceremony.jpg` | Unsplash — https://unsplash.com/photos/nyQi_13Zl3A (downloaded, not currently used) | Unsplash License |

`images/floral_plate.jpg` and `images/city_plate.jpg` are colour-graded crops of
the two photographs above, made for this project.

The four collection thumbnails in `images/cards/` are 16:10 crops of the
photographs in this file (`palace_facade.jpg`, `garden_ceremony.jpg`,
`city_dusk.jpg`, `palace_courtyard.jpg`), resized to 1200x750 for the gallery.
The rebuilt Royal Mughal thumbnail, `royal-mughal-nocturne.jpg`, is a 16:10
crop of the Pexels courtyard photograph listed below.

## Royal Mughal photographic rebuild (December 2026)

Used by `templates/royal-mughal.html`. The source photographs are Pexels stock
under the Pexels License (free for commercial use, no attribution required).
The files below are colour-graded, cropped and resized derivatives made for
this project.

| File | Source | Licence |
| --- | --- | --- |
| `images/mughal/courtyard.jpg`, `images/mughal/courtyard-arches.jpg`, `images/cards/royal-mughal-nocturne.jpg` | Pexels photo 33726142 — lantern-lit Rajasthan palace courtyard — https://www.pexels.com/photo/33726142/ | Pexels License |
| `images/mughal/jali.jpg` | Pexels photo 19521546 — Hawa Mahal facade at night — https://www.pexels.com/photo/19521546/ | Pexels License |
| `images/mughal/mandap.jpg`, `images/mughal/mandap-card.jpg`, `images/mughal/mandap-close.jpg` | Pexels photo 33485973 — “Elegant Outdoor Wedding Ceremony with Floral Decor”, an ivory-and-blush mandap at Udaipur Palace, by The Visionary Vows — https://www.pexels.com/photo/33485973/ | Pexels License |
| `images/mughal/mehndi.jpg` | Pexels photo 13042447 — bridal henna and gold bangles — https://www.pexels.com/photo/13042447/ | Pexels License |

## Code libraries (vendored locally)

| File | Version | Licence |
| --- | --- | --- |
| `js/vendor/three/three.module.js`, `js/vendor/three/addons/**` | three.js r160 | MIT |
| `js/vendor/gsap/gsap.min.js` | GSAP 3.12.5 | Standard "no charge" GSAP licence (greenSock.com/license) |

## Fonts

Cormorant Garamond, Italiana and Jost are served from Google Fonts under the
SIL Open Font License.

## Note on 3D models

No GLB/GLTF palace, door or mandap model was used: the permissively licensed
sources checked (Poly Haven, Khronos samples) do not carry Indian palace or
mandap models, and Sketchfab downloads require an account and per-model licence
acceptance. The architecture is therefore built as real Three.js geometry with
the CC0 PBR stone, marble, wood and gold materials above, and the mandap and
palace settings are photographs. `public/assets/models/` is present and empty.
