# BIQU Vault in Layout

Layout includes Vault Main and Expansion as fixed-size filament storage racks.
The empty rails, slot guides and leveling casters are visible in both variants.
The weighing deck and front display belong to Vault Main. The second tier of
Vault Main has six placements for detached BQDry Solo containers. Each
placement accepts one container, which follows the rack as it moves or rotates.
Select **Vault Main** and click an empty number to add a new Solo container.
To move an existing container, select it first and click an empty number under
**Move container to Vault**. Selecting an assembled Solo instead leaves its
heating base in place. Undo reverses the whole transfer in one step.

With several Main racks in the room, each has its own numbered list of slots.
Use the support menu to switch slots within the same rack. Occupied positions
are unavailable for transfers. You can also snap a container into place while
positioning it. The Duo action starts a separate desk or floor placement.

Place, rotate, duplicate and save them with the room. Both are included in the
room PNG, without loading a full printer model. Their rails are not offered as
printer support surfaces.

These exterior meshes were independently authored for 3D Print Rig from
[BIQU's public product photographs and dimension diagram](https://biqu.equipment/products/biqu-vault).
They contain no manufacturer CAD, STEP, photographs or copied screen textures.
The procedural model is maintained in
[`layout-biqu-vault.mjs`](../site/layout/layout-biqu-vault.mjs).

The published overall dimensions are **1061 mm wide, 280 mm deep and 1420 mm
high**, including the floor-standing envelope. The side frame depth is 193.5 mm.
Both models have five rows. Main has the weighing platform and illustrative
screen; Expansion has neither. The Main scale has a rounded metal pan,
a recessed joint and a front display with an illustrative weighing readout.
The modeled row slot counts, bottom to top, are
10/10/10/6/10 for Main and 10/10/10/10/10 for Expansion.

Tube sections, row heights, guides, casters, screen and weighing-platform
details are visual estimates. These are layout references, not manufacturing
models or load, docking, heating-clearance or mounting approvals. They do not
establish compatibility with a dryer, spool or other equipment. Screen markings
are original placeholders. BIQU product names identify the references; this
project does not imply manufacturer endorsement.

The independent geometry and implementation are covered by the
[3D Print Rig License](../LICENSE). The linked manufacturer photographs remain their owners' material
and are not redistributed here.

`scripts/test_layout_biqu_vault.mjs` checks both actual generated meshes,
fixed dimensions, normal/winding consistency, floor placement and overlap
rejection, unavailable printer supports, state round trips and A-to-B-to-A.
Browser review and physical fit remain separate checks.
