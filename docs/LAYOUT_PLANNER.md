# Layout planner

[Open the planner](https://psych0h3ad.github.io/3d-print-rig/layout/) to arrange
printers, desks and shelves in a room.

Open **Add** and search by model or item, or narrow the list to printers,
desks and racks, or accessories. Choose **Place** on a result and click
a spot in the room. Enter picks a single matching result. Press Escape
to cancel placement.

Search for **K3** to choose the existing Creality K3 or its four-spool
setup. The selection panel also switches between the two in place. Existing
plans keep their original K3. Both use a 420 × 482 mm base, a 65 mm rear
allowance and a 735 mm height allowance including tubing. The four-spool
version reserves an estimated 90 mm on either side (600 × 547 mm overall).
The [K3 manual](https://wiki.creality.com/en/k3-flagship-series/k3/user-manual)
shows the two holders per side and the feed paths. The display uses 200 mm
reels of width 66 mm. Allow extra working room for changing filament.

On a phone, tap the handle above the tabs to get more space for the room.
Swipe the handle up for a taller settings panel. Drag an object to move it,
or drag empty space to orbit in 3D and pan in plan view. Use two fingers to
pan and pinch to zoom. Tap a destination or drag and release to place a new
item. In landscape the settings appear beside the room.

On touch screens, open Add to expand the catalog. After placement, use
the bar below the scene to rotate, center, duplicate or adjust the selection.
For precise moves, tap Fine move to open the plan. Choose 1, 10 or 100 mm.
On short screens, tap the distance to cycle through these settings. Tap an
arrow to move once or hold to keep moving. Release to finish. One undo
reverses the whole press. Done returns to the previous view.

Use the camera button to navigate over objects without dragging them.
Tap it again to resume editing. The menu beside the tabs contains file
actions and the clipboard.

Select a Snapmaker U1 to fit or remove the optional
[U1 Top Cover](https://shop.snapmaker.com/products/top-cover-for-snapmaker-u1).
The store lists a 424 × 510 × 307 mm cover and a combined height of 753 mm.
The planner retains the deeper cable envelope and original support points.
The hood and filters are visual estimates. Check service space separately.

The planner is an alpha. Full-model PNG rendering uses registered defaults.
Placement uses the registered static printer envelopes.

In **Add**, use the **VORON** list to choose a registered build and size.
V0.2, V0.2r1, standard Trident, printed V2.4 and Switchwire use shaped
toolheads, plates, feed tubes and front controls in the lightweight view. Kit and custom builds keep
their own planning symbols. These shapes illustrate the registered envelopes.

Under **Output**, choose **Quick PNG** for a picture with the placement
models. This skips all full-model downloads, even for mixed rooms. Choose
**Create image** for the full models. Both 3D options return any printer
shown in detail to its lightweight view.

The Bambu Lab, Creality, QIDI, Flashforge and ELEGOO printer previews and
3D exports include the build sheet, toolhead and guides. Look through the door to
compare the head covers, nozzle recesses and the grip along the front of
each plate. Open reels on Flashforge printers show the winding at close range. The profiles, finish and markings are visual approximations. Use the manufacturer's
specifications for printable area, servicing and clearances.

In **Floor plan**, turn on dimensions and select a printer, furniture or a
group. Click a blue distance and enter the gap you want in millimetres.
Press Enter to move the selection. The side panel names the wall or object
in each direction. Use the two buttons below the values to balance the
left and right gaps or the top and bottom gaps. Devices on a desk move with it.
Undo restores the previous placement. The floor plan PNG includes the blue
dimensions when visible.

Each distance runs along a plan axis to the nearest room boundary or
registered envelope with overlapping height. It excludes the supporting
surface, door swings and maintenance space. An edit still has to pass
placement checks, including staying on the assigned surface. Resolve
overlaps or overhangs on the selection first.

Opening tools keep the floor plan visible while dimensions are edited in the
right settings panel. Select Window, Hinged, Sliding or Ventilation fan, choose
a size preset or enter exact dimensions, then click a wall. The active preset
is marked; custom dimensions leave the presets unselected. Lower-edge height
is measured from the floor and is omitted for doors. Keep placing retains the
tool for another placement. Cancel or Escape exits the tool without removing
openings already placed. Switching a settings tab exits placement and restores
the normal panel. These preferences do not change the saved plan format.

By default, copies of a printer share lightweight geometry. Grooves, fans,
bed markings and screens help identify the printer at a glance. They are
visual references. The registered outside dimensions still control placement.

Select a printer and choose **Detailed view** to move or rotate its full
default model directly in the room. Only one printer uses this view at a time.
Choosing **Simple view**, loading another printer in detail, removing the
printer or starting a 3D image export releases the model. This display choice
does not alter the saved plan or undo history.

## AXILOOP MC8 and MC8 Pro

Choose **AXILOOP** under Add. Each room model includes eight side spools,
eight feed loops, seven parked tools and one on the carriage. The Pro has
a glazed door and a dark upper enclosure. For planning, allow additional
space for servicing the printer, opening the door and changing spools.

| Model | Case width × depth × height (mm) | Including rack and feeds (mm) |
| --- | --- | --- |
| MC8 | 466 × 553 × 541 | 635 × 635 × 868 |
| MC8 Pro | 466 × 595 × 871 | 635 × 647 × 871 |

The desk check uses the case rectangle aligned to the front. The room
and neighbouring equipment use the full envelope. These are independent
visual reconstructions. Tube paths, spool details, the parked positions and
the door are illustrative. See the [product overview](https://signup.axiloop3d.com/mc8-series)
and [dimension table](https://www.psych0h3ad.tech/axiloop-mc8-preview/).

## Grid placement

Select a printer, accessory, desk, rack or group and choose **Grid placement**.
Choose a preset or enter columns, rows and edge gaps in millimetres. The original
stays at the selected corner and counts toward the total. For example, 3 columns
and 2 rows add five copies. The dimensions below the plan cover the entire grid.

Select a printer on a desk or shelf to place copies on that same surface.
Select the furniture to copy it with all its equipment. Each copy of a group
has its own label. Floor grids follow the room axes. A surface grid follows
the board, even when the furniture is rotated. A fixed mounting slot cannot
be copied separately.

The preview marks conflicts in red. **Find free space** checks the other
corners with the same counts and gaps. **Place copies** commits the entire grid
as one undoable edit. Escape cancels the preview. Checks use the existing
planning envelopes and door travel. Allow space for access and maintenance.

## Flashforge and ELEGOO

Choose the brand in **Add**, or search for **AD5X**, **Creator 5**, **CC1**
or **CC2**. Both the editor and PNG export show the side reels and screen.
The envelopes below are for space planning with those accessories in place.

| Display model | Width | Depth | Height |
| --- | ---: | ---: | ---: |
| [Flashforge AD5X](https://www.flashforge.com/products/flashforge-ad5x-3d-printer) | 462 mm | 402 mm | 542 mm |
| [Flashforge Creator 5](https://www.flashforge.com/products/flashforge-creator-5) | 520 mm | 443 mm | 710 mm |
| [Flashforge Creator 5 Pro](https://www.flashforge.com/products/flashforge-creator-5-pro) | 520 mm | 425 mm | 722 mm |
| [ELEGOO Centauri Carbon](https://www.elegoo.com/products/centauri-carbon) | 496 mm | 442 mm | 490 mm |
| [ELEGOO Centauri Carbon 2 Combo](https://www.elegoo.com/products/centauri-carbon-2-combo) | 500 mm | 480 mm | 743 mm |

The [AD5X user guide](https://wiki.flashforge.com/resource/pictures/ad5x_picture/ad5x_introduction/ad5x_user_guide_%28cn%2Ben%29.pdf#page=7)
lists 363 × 402 × 448 mm with the screen and excludes the spool holder.
The original Centauri Carbon uses a 398 × 404 × 490 mm machine reference.
For these two printers the larger layout envelopes include estimated side,
front or overhead space. The other three use the published overall dimensions.
All five are original visual approximations. Leave additional clearance for
replacing spools, opening doors, lifting covers and moving tubes.

## Printer stations

Under **Add**, select the furniture category or search for Station. Place
the cabinet, then choose its top as the printer support. Room plans store
the station model and keep the top dimensions fixed. Dimensions below are
in mm, ordered by width, depth and height.

- [BIQU Panda Station](https://biqu.equipment/products/biqu-panda-verse-storage-solution-for-h2d) and its open Naked variant, both modelled at 490 × 510 × 761
- [Bambu Station](https://manuals.plus/m/8ee7250fff5e9899e6fb67fe0ca6d42f05461b88dcc792bb084eb6badee5704c), 422 × 477 × 571
- [Bambu Station L](https://bambu-lab-jp.myshopify.com/en/products/bambu-station-l) Frame and Enclosed, [494 × 600 × 570](https://manuals.plus/m/9a4406b3e9b2e409b912c56c208c88bad537635964e9b6e7c442738249773215)

Drawers and doors stay closed. Check the feet, service space and load
against the actual products. These exteriors are drawn from public references.

## BIQU Panda Perch

Select a P1P, P1S, X1 Carbon, X1E, H2S, H2D or H2C. In **BIQU Panda Perch**,
choose the rack alone or one or two identical AMS or AMS 2 Pro units. To
start from an empty Panda Station, select the cabinet, choose the printer
and click **Add to station**. This places the printer, rack and two AMS 2 Pro
units together. The printer and rack move as one item. Switching the preset
closes both lids. The cabinet stays separate.

The [P1 and X1 guide](https://global.bttwiki.com/Panda-AMS-Holder.html)
shows the single and paired rails. The [single rack drawing](https://biqu.equipment/cdn/shop/files/1060000793-Panda_Perch_1000_20250807_5.jpg?v=1758938797)
gives 396 × 360.5 × 135.5 mm. The paired width is estimated at 750 mm.
The [H2 rack](https://global.bttwiki.com/Panda_Perch_H2D.html) keeps its
extended rails at [754 × 460 × 145 mm](https://cdn.shopify.com/s/files/1/1619/4791/files/16-BIQU_Panda-Verse_H2D_dimensions_Perch_Den_Station.jpg?v=1776152997).
The top of the modelled printer frame sets the mounting height.

The room and obstacle checks include the widest part of the preset and
open lids. The support check uses the printer base. On either Panda Station
the H2 presets use the four modelled pads, since the outer shell projects
slightly beyond the top. Confirm the actual support, load rating and access
before installation. Accessory baskets, cable runs and mixed feeders are
outside these previews.

## QIDI accessories

Select a Max4, Plus5, Q2 or Q2C and choose **Add QIDI BOX on top**. The
closed stack moves as a single item. Removing the BOX restores the original
printer. The independent placement option is also available on Plus4.
[QIDI recommends side placement](https://qidi3d.com/blogs/guides/how-to-setup-multi-color-3d-printing)
on Plus4 when printing PLA or PETG. Choose the correct hub for each model.
[Smart5](https://qidi3d.com/products/smart5) is a 322 × 344 × 410 mm
standalone reference.

Open **Add** and choose **QIDI BOX** or **Polar Cooler** in the QIDI list.
Place each unit separately on a desk, shelf or floor. Saved BOX placements
keep their position and rotation. Leave room for the
[rear connections](https://wiki.qidi3d.com/en/QIDIBOX/basic-function) and
[the cooler hose](https://wiki.qidi3d.com/en/extruder-cooler).
The dimensions cover the closed units only. Layout does not route tubing
or check mounting compatibility.

| Model and product reference | Width | Depth | Height |
| --- | ---: | ---: | ---: |
| [QIDI BOX](https://qidi3d.com/products/qidi-box) | 357 mm | 300 mm | 234 mm |
| [QIDI Polar Cooler](https://qidi3d.com/products/qidi-polar-cooler) | 234 mm | 92 mm | 214 mm |

## Filament dryers

In **Add**, choose a dryer, point at a desk, shelf or the floor and click to
place it. The same exterior appears during editing and in exported images.

| Model and product reference | Width | Depth | Height |
| --- | ---: | ---: | ---: |
| [SUNLU FilaDryer S4](https://store.sunlu.com/products/sunlu-filadryer-s4) | 458 mm | 218 mm | 312 mm |
| [EIBOS Polyphemus](https://shop.eibos3d.com/products/pre-order-eibos-3d-filament-dryer-polyphemus) | 205 mm | 275 mm | 317 mm |
| [Drywise v1.5 with Autoloader](https://drywise.co/products/drywise-in-line-filament-dryer-v1-5-with-autoloader) | 145 mm | 590 mm | 540 mm (estimated) |
| [Creality SpacePi X4](https://www.creality.com/uk/products/creality-spacepi-x4) | 382 mm | 290 mm | 270 mm |
| [Bambu Lab AMS HT](https://wiki.bambulab.com/en/ams-ht/manual/intro-and-connection-guide) | 114 mm | 280 mm | 245 mm |

These models use original geometry based on published dimensions and
product photos. Spools illustrate capacity. The Polyphemus uses the standard
case with the handle included in its height. Allow extra space to open or
remove covers and route filament.

The [SpacePi X4](https://cdn.creality.com/ow/official/091e8007-39af-4418-aa46-75e97f1fd6ef.pdf#page=4)
has two chambers, each with two plugs on the lid and two at the rear.
On the [AMS HT](https://cdn1.bambulab.com/documentation/h2d/en/AMS_HT_20250109.pdf#page=20),
the upper rear outlet is the bypass and the lower outlet is the standard feed.
These features help orient the units. Their positions are approximate.
Placement checks use the closed cases and exclude tubing and lid travel.

With the controls facing you, the Polyphemus has three filament outlets
at the back of the lid and an adjustable vent in front of the handle.
Three more outlets sit above the display and two at the rear of the base.
See the [EIBOS manual, pages 2 and 8](https://cdn.shopify.com/s/files/1/0816/2449/8462/files/Polyphemus_instruction_manual.pdf?v=1780310032)
and [product description](https://eibos3d.com/pages/polyphemus-page-2).
Outlet positions and diameters are approximate.

Drywise is an inline dryer. The model includes the rear desiccant cartridge,
the upper input and angled lower output, and a top controller. Layout adds
an estimated 40 mm for that controller to the published 500 mm case height.
Choosing a shallow shelf in the support menu turns the unit 90° when its
footprint fits sideways. The usual checks for obstructions and height still apply.
Leave **at least 100 mm free on the right** and space behind for tubing.
The placement check only uses the model envelope. It does not reserve that
extra space or include an external spool. See the
[Drywise manual, pages 7–10 and 33](https://cdn.shopify.com/s/files/1/0553/2155/9178/files/Drywise_User_Manual_b2e70c65-460b-45d3-9864-5ad8e18f8c80.pdf?v=1790659899).

## Arrange the room

1. Choose a rectangular, L-shaped or custom room. Enter width, depth and wall
   height in **millimetres**. For an L shape, set the cut width and depth; for a
   custom outline, enter one `X, Z` corner per line. Press **Update room** to
   apply a shape change. Invalid or crossing outlines leave the current room
   unchanged. Custom width and depth show its bounds without changing its shape.
2. Choose a desk or shelf, move the preview to the desired position and click to
   place it. Set its width, depth and height. Desks have a 30 mm
   top. Shelves have an adjustable board thickness and individual board heights.
3. Choose a printer and point at the floor, a desk top or a shelf board to place
   it there. A green preview can be placed; a red preview cannot. Enable
   **Keep placing** to place several copies, or hold **Shift** when clicking.
   The preview explains room, support and overlap conflicts.
   **R / Shift+R** rotate the preview;
   **Esc** or **Cancel** leave the plan unchanged.
4. Drag an object to move it. In 3D, drag empty space to look around, or use the
   right mouse button to orbit and the middle mouse button to pan. Scroll to
   zoom. No move/view mode switch is needed.
   Use **2D plan**, **3D**, **Front** and the fit control to inspect the layout.

A printer on furniture moves and rotates with that furniture. Its X, Z and
rotation fields are local to the selected support surface. Changing its support
centres it on the new surface. Resizing furniture preserves the printer's local
position. Movement stays within the room and the selected support surface.
Drag along a wall to slide against it; pulling away responds immediately.
Changes that would put an object beyond those boundaries are not accepted.
When turning beside a wall, the object moves inward as needed, turns and returns
toward its starting position. This also works for groups and supported printers;
other objects and the edges of the support surface still limit the movement.

For a printer on a desk or shelf, typing an angle, using a rotation button or
pressing **R / Shift+R** picks it up, reorients it and places it at the nearest
valid final position on the same support. Intermediate diagonal clearance is
not required for these discrete edits. The authored feet/support footprint must
fit on that surface; the complete printer envelope must remain inside the room
and clear of other envelopes. Valid bed/body overhang remains allowed when its
feet are supported. If the requested final angle cannot be placed, the plan is
unchanged. Continuous scene-handle drags, floor printers and furniture/group
turns retain their swept-motion rules. Each completed edit is one undo step.

Furniture and printer envelopes also block one another when their footprints
and heights overlap. Dragging stops at contact and can slide along the other
object. Touching edges are allowed. A printer may sit on its own desk or shelf;
printers on different shelf boards remain separate when their heights allow it.
These are outside-dimension planning envelopes, so allow extra working space.
Older plans with overlaps still open and show the affected objects; move them
apart before rotating or arranging them further.

The scene toolbar provides Select, Printers, Desk, Shelf, Window, Hinged,
Sliding and Ventilation fan tools. Use **1–8** outside text fields to switch
tools, or click their buttons. Furniture and opening tools start a preview;
nothing is added until you click a valid position. **Printers** opens the
searchable catalog.

Drag the divider beside the settings panel to change its width, or use the
button on the scene’s right edge to hide and reopen it. The divider also accepts
Left/Right (16 px), Shift+Left/Right (64 px), Home and End. Escape cancels a
divider drag. Panel width and visibility are saved separately from the room plan;
they do not add undo steps. The settings skip link, object search and printer
catalog reopen the panel before focusing their controls. Narrow desktop windows
retain their existing layout.

The settings panel keeps four tabs at the top: **Selected**, **Add**, **Room**
and **Output**. The item list is a collapsible drawer at the bottom, leaving the main area for
the current settings. **Show items** opens it; its search, checkboxes and group
tools remain available. Switching tabs retains the drawer setting. Select an object to open its position and
rotation controls. Filter the list to printers, furniture or units, or search
by name or unit letter. Press **/** outside a text field to focus the search.
Tab changes preserve unfinished form entries; selecting another object opens
**Selected**.

## Windows, doors and ventilation fans

Before clicking a wall, use **Set size, then place** above the scene to choose a
size preset or enter width, height and lower-edge height in millimetres. The
preview uses those exact dimensions; an opening that does not fit stays red.
Empty or invalid dimensions block placement. **Keep placing** keeps the same
settings for the next opening; Shift-click also places another copy. Each click
adds one undo step. Escape or Cancel ends placement without adding an opening.
These placement preferences do not change the room until a valid click.

Choose **Window**, **Hinged**, **Sliding** or **Ventilation fan** from the scene
toolbar, or under **Room → Windows, doors and fans**. Starting placement opens a
2D plan fitted to the room. Switching between opening types keeps the working view. **Fit room**
reframes the plan without leaving the tool. Point near a wall to see a green preview and click to place;
a red preview means that no free span fits. Corners and existing openings clamp
the preview to an available span. Press **Esc** to cancel without changing the plan.

Click an opening in the plan to edit its properties under **Selected**. Drag it along
its wall to preview a new position, then release to apply one undoable edit.
Dragging stops at corners and neighbouring openings; it cannot pass through
another opening with overlapping height. **Esc** cancels the drag. In 3D, click
or drag the visible frame, pane, door leaf or fan marker to select or move that
opening. The preview does not change the saved wall cutout until release.

In **2D plan**, select an opening to show two end handles and its current width.
Drag either handle to resize it while keeping the opposite end in place. The
handle stops at wall ends and vertically overlapping neighbouring openings.
Arrow keys on a focused handle move that end by 10 mm, or 100 mm with Shift.
Each completed drag is one undo step. Escape, pointer cancellation, a changed
room or a resized view cancels the preview. These handles do not appear in PNG
exports. Height and lower-edge height remain editable in **Selected**.

The **Selected** inspector includes editable width and height for every opening,
window sill height, fan lower-edge height above the floor, dimension presets and
door-opening controls. Drag to position it, or expand **Wall position** for a
wall number and offset. **Center on wall** provides quick alignment.

The numbered-wall **Add window**, **Add door** and **Add ventilation fan** controls
under **Place by wall number** remain available for precise form-based placement.
Set the dimensions and distance from the start of the wall in **Selected**.
Choose a hinged or sliding door. Hinged doors have
left/right hinges and an opening angle; single-panel sliding doors move along
the wall with a chosen direction and opening percentage.
The selected wall's length is shown in millimetres. Openings cut through the
wall in 3D and have symbols in the 2D plan and exported images.

Ventilation fans start at 300 × 300 mm with their lower edge at 1800 mm, lowered
as needed to fit the wall. Choose 150, 200 or 300 mm square presets, or edit the
dimensions in **Selected**. The fan is a planning marker for its wall location
and size. Fan settings are included in browser saves, layout JSON and undo/redo.

An opening must fit within its wall and cannot overlap another opening.
Changes that would remove its wall or make it too small are rejected; move or
remove the opening first. Room resizing retains the wall attachment, and
reversing or reordering the same outline preserves its physical location.
Openings are included in layout JSON, undo and redo. Existing plans continue
to work without them.

A warning highlights furniture or printer envelopes in a door's swing area,
and door swings that reach another wall. These warnings do not block placing
or copying furniture and printers.
This is a conservative planning envelope, not a construction or physical
clearance assessment. Room containment remains the boundary for placement.

## Printer farms and reusable sets

Hold **Shift** and click objects in the scene to select several at once. In
**2D plan**, hold **Shift** and drag a box around complete footprints to add them
to the selection. Selected objects have teal outlines; furniture includes its
printers, and existing groups are selected together. **Alt+Shift-click** selects
a single furniture or floor-printer member of a group. Selection does not move
objects or change the saved plan. **Esc** cancels a box gesture; outside a gesture
it clears the checked selection.

The selection bar shows the count and provides **Group**, **Duplicate** and
**Clear selection** without opening Unit tools. **F** frames all checked items.
Group items before moving or rotating them together. A plain click returns to
editing one object. Selection outlines are omitted from exported images.

Use the checkboxes in **Items** to choose desks, shelves or floor printers,
then open **Unit tools** and select **Create group**. The name is optional and can be
changed later. Leaving the name field applies a valid name once; the unit
keeps its letter code. **Select all** and **Clear selection** speed up larger plans.
Printers on a chosen desk or shelf are included automatically. Selected roots
can be regrouped directly: they move out of their previous groups, while the
unselected members of those groups stay together in place.

Click a grouped object in 2D or 3D to select the whole set. Drag to move it,
use the rotation handle or **R** to turn it, and press **F** to frame all its
members. The printers keep their positions on their original shelf boards or
desk tops. **Alt-click** or a member button in the group editor selects an
individual object. **Ungroup** keeps every object in place; deleting a selected
group removes its furniture and printers together. Both actions support undo.

**Duplicate** starts a preview of the complete set. **Save set** adds it to
**Saved units** under **Add** in this browser; choose **Place** to reuse it in another plan.
Click to place, enable **Keep placing** or hold **Shift** for more copies, and
press **R** to rotate the preview. Red previews reject room, support, height or
envelope conflicts without adding part of the set. Each copy gets its own object IDs and support
references. Units also receive a letter code: **A**, **B**, **C**, through **Z**,
then **AA**, **AB** and so on. The code appears in the list, beside the unit in
the scene and in exported 2D plans. It stays separate from the name and survives
renaming, save/load and undo/redo. Deleting another unit does not renumber the
remaining ones. A newly placed copy receives a new code in the destination
plan. New copies always start in simple view.

Groups are included in the normal layout JSON and survive save/load and
undo/redo. Saved sets are stored separately in the current browser, with up to
24 sets. **Copy** and **Paste** work on an object, a group or the checked roots.
Furniture copies include their printers, board attachments and saved machine
configuration IDs. Copying only a supported printer copies that printer alone.
Use **Ctrl/Cmd+C** and **Ctrl/Cmd+V** to transfer a set between Layout tabs or
browsers. The toolbar Copy and Paste use the system clipboard, including copies
from another tab. Your browser may request clipboard permission. If access is
unavailable, use the keyboard shortcut; an older in-tab copy is not substituted.
Pasting starts a preview: click to place, use **Keep placing** or Shift for more
copies, or press Esc to cancel. The source objects stay unchanged.
Existing layout files without
groups still open. Planning envelopes do not include moving-part or service
clearances; leave access space around each row of printers.

With the scene focused, **Ctrl/Cmd+A** checks all roots, **Ctrl/Cmd+G** groups
the selection, and **Shift+Ctrl/Cmd+G** ungroups the current group. Text fields
retain their normal selection and clipboard shortcuts.

Press **F** with the scene focused, or use the focus button beside the selected
object's rotation controls, to frame the selected object. A selected desk or
shelf includes its attached printers. This adjusts the camera without changing
the plan. The room-fit button still frames the whole room.

**2D plan** shows flat furniture and printer footprints without perspective or
height projection. Drag empty space to pan and scroll to zoom; the plan does
not rotate. Switching back to 3D restores the three-dimensional scene.

**Dimensions** adds room-edge measurements and a scale bar to the flat plan.
Selecting a rectangular object also shows its two footprint dimensions. These
annotations stay readable as you zoom and are included in the plan PNG; turn
off **Dimensions** for an image without them. Measurements use the saved room
outline and static placement envelopes. They do not include moving-part or
maintenance clearances. The selected-object controls show its name and width ×
depth × height in both 2D and 3D.

Select an object to show its rotation controls. Drag the angle handle left or
right to rotate in 15° steps. Hold **Shift** for 1° steps, or use the arrow
buttons for 90° turns. **Esc** cancels a drag. Printers on a desk or shelf rotate with it.

With the scene focused and an object selected, arrow keys move it by 10 mm
or 100 mm with Shift along the room's X/Z axes, including on rotated furniture.
**R** turns it by 90°; **Shift+R** turns it by −90°.
Numeric fields apply on Enter or when leaving the field. Clicking an object
finishes the numeric edit and returns arrow-key control to the scene. Invalid
or conflicting edits keep the previous position. Room dimensions remain a
draft until **Update room** is pressed. Objects can be duplicated or
deleted. **Ctrl/Cmd+D** starts a duplicate preview and **Delete** removes the
selection. New objects and duplicates enter history only after placement;
cancelled previews do not affect undo or saved plans. Nearby edges and centres
align within 14 mm when a valid position exists; hold **Alt** to disable grid
and alignment snapping. Before deleting occupied furniture, explicitly choose to move its printers to the floor. Move printers
off a shelf board before removing that board.

## Room appearance

Under **Room → Appearance**, choose painted plaster, linen wallpaper or fine
vertical stripe wallpaper for the walls, and oak planks, light concrete or
neutral tile for the floor. Each choice applies immediately and supports undo
and redo. Changing the outline, importing SVG or updating room dimensions keeps
the chosen finishes. Appearance changes also keep an unfinished outline draft.

Finish choices are included in browser saves and exported layout JSON. Older
plans without appearance settings open with painted plaster and oak planks.
Reset restores those defaults along with the empty room.

The version-1 JSON contract is `room.appearance: {wall, floor}`. Wall values are
`paint`, `linen` and `stripe`; floor values are `oak`, `concrete` and `tile`.
Loading or saving a plan with no appearance object adds `{wall: "paint", floor:
"oak"}`. When present, the object requires both fields and accepts no extra
fields. Unknown finish values are rejected without replacing the current plan.
A shape-only `SET_ROOM` retains the existing appearance; an explicit appearance
object replaces it. The enum contract is defined in
[`layout-finishes.mjs`](../site/layout/layout-finishes.mjs).

## Draw or import an outline

Open **Room** and choose **Edit outline**. Drag a numbered corner to move it.
On a touchscreen, a corner snaps into line with its neighbours as you drag.
Tap a corner to reveal the arrow buttons. Tap the step size to cycle through
10, 100 and 1 mm. Hold an arrow to move continuously, then undo that move
in one step. You can also enter exact X and Z coordinates.

Pinch to zoom or drag empty space to pan. The fit button shows the entire
outline. To split a wall, choose **Add corner** and tap the wall. To draw a
new outline, tap each corner in order and tap corner 1 to close it.

**Import SVG** opens a preview on your device. Select an outline and check
the real width in millimetres. Changing the width scales both axes together.
The editor rounds visible wall lengths to the nearest millimetre. The file
stays in your browser.

Choose **Use outline** to apply your changes, or close to discard them.
Use the plan as a reference and verify dimensions on site.

## Save and restore

Edits are saved in this browser when browser storage is available. **Export
layout JSON** downloads a portable plan; **Import** restores a saved plan with
its object IDs, placements and furniture attachments. Invalid files or unknown
printer IDs are rejected without replacing the current plan.

An older plan with objects outside the room or their support opens with a
repair notice. Move those objects inside. Editing, JSON saving and flat-plan
images remain available; detailed 3D image export stays disabled until the
boundary problems are fixed. Existing placements are not silently relocated.

Undo and redo apply to edits in the current session.
**Ctrl+Z** (or **Cmd+Z**) undoes an edit; **Ctrl+Shift+Z** /
**Cmd+Shift+Z** or **Ctrl+Y** redoes it. In text and number fields, the browser's
own text undo is retained. These shortcuts pause during image rendering and
room-outline editing.
Reset clears the room's objects. Export a JSON copy before clearing browser data or moving to another
device; a PNG does not contain an editable plan.

## Preview and PNG

Simple view uses lightweight proxies without downloading full printer
models. Simple bed, base and foot shapes help show contact with the
floor or furniture. The shown printer dimensions are static outer envelopes from
the registered source models, **not build volumes** or complete motion/service
envelopes.

Press **Create image** when ready. The browser loads, draws and releases
one printer model in its registered default configuration at a time, then
offers a PNG from the **current camera angle**, with a **1920 px long edge**
subject to the browser's GPU limit.
In **2D plan**, **Create plan image** exports the flat plan without loading full
printer models. In 3D, the full models are used for the image; the editable scene
stays lightweight. Walls and floors use the selected finishes. The 3D grid is
off by default and is omitted from detailed images. Room lighting stays the
same when switching the site theme. Furniture casts soft shadows; the soft
contact beneath a printer follows its planning envelope, not its individual
CAD feet.
**Cancel** stops the operation and retains the plan.

Transparent model geometry and textures may need to remain until the last
rendering pass. Their retained data has a **24 MiB cap**; exceeding it stops the
render with an error. This is not a limit on total browser memory. Reduce the
number of detailed printers and retry if necessary. A failed or cancelled
render does not produce a completed PNG.

## Planning limits

One plan can contain up to **1,000 printers and accessories combined**.
An AMS or a dryer counts toward this total, including when placed on a desk
or shelf. Grouping preserves the individual count. Furniture (64 items) and
groups (64) have separate limits. Large plans can take longer to display.
Use the 2D plan for an overview or to export an image without loading detailed
models.

Placement notes compare room, furniture and printer envelopes. They do not
establish native-solid collision clearance, furniture load ratings or safe
operation. Allow additional space for moving beds, doors, spool holders,
cables, ventilation and maintenance. Select a printer and use **Open printer / sources** to reach its existing
viewer and References for the exact source versions, licenses, configuration
and model limitations.

## PopStation Mini cabinet

The selectable PopStation Mini uses BIQU's supplied 70-part cabinet mesh.
Its source STEP is not distributed. Four separately identified rubber-pad
exterior references follow BIQU's official installation images; their detailed
profile, bore, placement and fastening are estimates. The source cabinet is
translated rigidly above those references; its component matrices and source
triangles are unchanged. The cabinet has no added spools, holders or feeders.

Older cabinet selections, saved groups and clipboard units migrate to this
model while retaining object IDs, X/Z positions, rotations and attachments.
The cabinet's measured depth differs from the former approximate reference;
existing boundary conflicts are reported rather than moving objects silently.
The U1 planning support follows the supplied deck at the composed height.
Small differences between the four reference foot heights remain; this is not
a load, fastening or native-solid mounting qualification.

Pad references: [BIQU installation and dimensions](https://neo.bttwiki.com/en/docs/more-series/pop-module/popstation-mini/).

Whalen CUS48ZB-SV and CUS77IR4S-BS furniture references are described in
[Whalen rack references](WHALEN_RACKS.md).

BIQU Vault Main and Expansion are fixed floor-standing filament racks. Their
rails are not printer supports. See [Vault source and model scope](BIQU_VAULT.md).

[BIQU BQDry Solo and Duo dimensions and model scope](BIQU_BQDRY.md).
