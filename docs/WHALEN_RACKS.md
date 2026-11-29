# Whalen rack layout references

Layout offers **CUS48ZB-SV** with five solid shelves and **CUS77IR4S-BS** with
four wire decks under furniture. Place a rack, select a shelf as a printer's
support, and adjust its shelf heights in the selection panel. The complete
layout retains rack identity, shelf heights, attached printers and rotation
through save/load, duplication and undo/redo. Racks also appear in PNG output.

These are original procedural exterior models authored for 3D Print Rig from
Whalen's publicly available product dimensions, assembly diagrams and product
photographs. They are not manufacturer CAD. No BILT model, database, screenshot,
texture or scene graph is used by this implementation. Manufacturer artwork and
photographs are not included in the generated geometry.

| Model | Nominal metric drawing dimensions, W × D × H | Reference parts |
| --- | --- | --- |
| CUS48ZB-SV | 1220 × 610 × 1829 mm | Eight posts, four post inserts, ten long beams, ten short beams and five solid shelves |
| CUS77IR4S-BS | 1955.8 × 610 × 1830 mm | Two welded upright frames, eight beams, twelve channels and four wire decks |

The metric and inch labels are rounded independently on the original drawings.
The planner uses the metric labels above. Flange width, slot shape and pitch,
sheet thickness, wire spacing and initial shelf elevations are visual estimates.
The shelf count and overall dimensions remain fixed. The inset shelf surfaces
are conservative planning regions within the authored posts, not a certification
of contact, strength or support. Shelf height controls do not establish actual
mounting-hole increments or manufacturer-approved positions. The drawings' full
shelf counts are retained; the planner does not offer a reduced-shelf recipe.

No load rating, anti-tip installation, modified configuration, printer operating
clearance or physical fit is certified. Follow the manufacturer's instructions
for the real rack. A rendered arrangement does not replace those instructions.

Sources:

- [CUS48ZB-SV product](https://whalenfurniture.com/product/72in-5-tier-black-and-silver-solid-shelf-industrial-rack/), [assembly manual, 2024-06-03](https://whalenfurniture.com/wp-content/uploads/2024/10/AIDI-CUS-CUS48ZB-SV-1600212-5-ShelfStorageRack-THAILAND-20240603.pdf), [dimension drawing, 2024-09-06](https://whalenfurniture.com/wp-content/uploads/2024/10/Line-drawing-CUS48ZB-SV-1600212-5-ShelfStorageRack-20240906JD.pdf).
- [CUS77IR4S-BS product](https://whalenfurniture.com/product/72in-4-tier-black-wire-shelf-industrial-rack/). Its exact linked assembly manual and dimension drawing are identified in `WHALEN_RACK_SOURCES.json`.

`site/layout/layout-whalen-data.mjs` stores the independent primitive recipe;
`layout-whalen-racks.mjs` generates opaque mesh buffers with real open slots and
wire-grid geometry. The renderer shares immutable geometry between rack copies;
each shelf group retains its own placement. No full printer model is fetched for
a rack preview. Original code and generated geometry use the project's MIT
license; manufacturer reference documents, designs and marks retain their rights.

To keep delivery below its existing cap, `TOOLCHANGER_CONFIGURATIONS.json` is
tracked with an exact source-catalog SHA256. Its transformation removes only
whitespace outside strings from the previously approved body; strings, numeric
literals, array/object ordering and every value remain unchanged. No model is
removed or substituted. The build-only delivery contract remains excluded from
the published site.
