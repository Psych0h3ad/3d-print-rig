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
Select an empty level's minus button to remove that shelf and its beams.
**Add level** tries an open preset height first, then a free interval. Each rack
keeps at least one shelf and accepts up to its original count. Move equipment
off a shelf before removing it. Other surfaces retain their IDs and positions.

On the solid CUS48ZB-SV, **Split into two low racks** follows option 2 on
page 5 of the manual. With all five shelves installed, three stay in the first
bay and two move with the second. Click to position the second bay or cancel
to keep the tall rack. The operation takes one undo step. With two to four
shelves installed the planner divides them as evenly as possible. Each bay
uses one section of the original posts and caps (about 917 mm tall). Heights
are planning estimates. Supported devices follow their own shelf, with new
heights checked against device envelopes. The two units can be moved and
rotated independently. The wire version has continuous side frames and does
not offer a low split.

For the four-level wire rack, enable **Shelf liner** on a level and choose its
color and thickness (1–50 mm, initially 12 mm). **Apply to all levels** copies
the selected settings to every installed wire deck. The shelf height still
refers to the wire top. Equipment stands on the liner and follows changes in
thickness. Remove the liner by clearing its checkbox.

The modeled liner follows the 1904.8 × 571 mm wire envelope with reliefs
along the two side braces. The central 1897.6 × 571 mm rectangle is used
for support checks. These are planner dimensions, not a cutting template.

The inset shelf surfaces are conservative planning regions. Reduced shelf
counts and edited positions are layout studies. Check the real mounting
points and the manufacturer's requirements before assembly.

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
a rack preview. The [3D Print Rig License](../LICENSE) covers the original code and
generated geometry. The rights to manufacturer documents, designs and marks
remain with their owners.

To keep delivery below its existing cap, `TOOLCHANGER_CONFIGURATIONS.json` is
tracked with an exact source-catalog SHA256. Its transformation removes only
whitespace outside strings from the previously approved body; strings, numeric
literals, array/object ordering and every value remain unchanged. No model is
removed or substituted. The build-only delivery contract remains excluded from
the published site.
