# TerraPath model credits

The current digital twin combines deterministic browser-native geometry with locally vendored Kenney GLB building models. It remains offline and does not depend on remote model URLs.

## Candidate collections reviewed

- **Kenney City Kit (Commercial)** — Kenney — https://kenney.nl/assets/city-kit-commercial — Creative Commons CC0. Intended for commercial towers and contemporary buildings. Selected GLB models are vendored under `architecture/commercial/`.
- **Kenney City Kit (Suburban)** — Kenney — https://kenney.nl/assets/city-kit-suburban — Creative Commons CC0. Intended for residential buildings. No files are currently vendored.
- **Kenney City Kit (Roads)** — Kenney — https://kenney.nl/assets/city-kit-roads — Creative Commons CC0. Intended for roads and transport props. No files are currently vendored.
- **Kenney Nature Kit** — Kenney — https://kenney.nl/assets/nature-kit — Creative Commons CC0. Intended for vegetation and landscaping. No files are currently vendored.
- **Quaternius Downtown City MegaKit** — Quaternius — https://quaternius.com/packs/downtowncitymegakit.html — CC0 as stated on the collection page. Intended for modular downtown architecture. The free download is selected through the collection page; no files are currently vendored.

When a local asset is added, record its source collection, creator, URL, license, and any scale/material modification in this file. Do not present procedural TerraPath geometry as third-party artwork.

## Vendored assets

`architecture/commercial/building-*.glb` (19 models) are from Kenney City Kit (Commercial) v2.1, downloaded from the OpenGameArt mirror at https://opengameart.org/content/city-kit-commercial. The included `License.txt` is retained in the source archive. TerraPath normalizes the imported model bounds at runtime and adds no texture or mesh modifications.
