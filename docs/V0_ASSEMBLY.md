# V0 assembly steps

Search by stage title, source part name or source key. The current stage lists its
source items; selecting a displayed item focuses its real geometry. Clicking a
visible source part in the viewport shows its identity and a link to its stage.
Hidden source alternatives remain identified in the list without being exposed.

The reader can check completed stages, resume in the same browser, and export or
load a separate progress JSON. Progress is pinned to the machine, model, manifest,
stage document and manual revision. A mismatched progress file is rejected before
changing the view. This checklist is a personal record, not assembly inspection.
It does not change the existing machine-configuration save format.

Individual source items also have their own checkboxes. Use **Fasteners** to
filter named screws, nuts, washers, shims and inserts, or **Unchecked only** to
find remaining items. **Next unchecked part** focuses a displayed source item
without marking it checked. The selected 3D part can be checked directly too.
Stage completion and individual part checks remain independent records.
Names and sizes come from the source; same-name occurrence numbers count only
this stage's source items, not a purchasing BOM. Hidden alternatives cannot be
checked as displayed parts. No generic fasteners or new mounting claims are added.

Progress v2 stores exact checked source keys. Source-matching v1 files migrate
without inventing part checks. Unaffected stage records are retained. When the
grouped XY preparation is split into new operations, its old completion marks
are cleared and it resumes at the insert operation; individual source-part
checks stay with their original keys.
The expanded head sequence similarly keeps part checks and unaffected stages,
while its earlier grouped head operations require a fresh check. Old progress
can resume at the corresponding preparation step even when the old stage ID
has been replaced.
On reopening, an existing record for the current guide takes priority. Otherwise,
the most recent supported source revision is resumed, with v2 preferred over
v1 for that revision. Retained older records do not replace newer progress.
Browser storage uses a separate v2 key while preserving old v1 storage. Import
is capped at 512 KiB; actual-asset audits require a complete source-part checklist
to fit that limit. Unknown, duplicated or sparse source records are rejected
before replacing the current progress. Clear and undo cover both record types.

Open **Assembly steps** in the V0 printer's Configuration tab. The temporary view uses the stock assembly and closed enclosure at its CAD reference pose. Select a stage, use Previous/Next, or focus the added parts. The manual link opens the pinned document at that stage's page. **Return to previous configuration** restores the previous Mod selection, pose, appearance, enclosure settings and camera.

V0.2 has 264 stages and 1,653 exported source leaves. V0.2r1 has 269 stages and 1,678 leaves. Preparation, preloaded fasteners, inspection and wiring instructions are retained even when they add no modeled parts. Electronic board components count as individual source leaves. Most stages show cumulative final CAD positions; this view does not animate insertion, screw tightening or wiring.

The controller-cooling fan, skirts/display, bottom and motor panels, spool
supports, transparent panels/door and top-hat operations now separate preparation,
placement, original fasteners, storage and reference checks. Prepared fan mount
and insert parts return when the lower mount is fitted, before its fixing screws
and fan are introduced. Previously grouped operations require a fresh check;
unchanged operations and all original part checks remain attached to their exact
source identities. The original M3x10 screw named `M3x10 BHCS (3)` belongs to
the motor-cable support operation, rather than the earlier front-frame operation.
Its source pose is preserved; native engagement and holding remain unverified.

Fourteen pinned gzip JSON bodies contain the editable stage/source tables and
eight-language phrase dictionaries. They are data, not executable compressed code.
Before changing the current configuration, the reader receives and validates the
complete bundle using encoded and decoded lengths and SHA-256 hashes. Failure
keeps the previous configuration available for retry. Raw source JSON stays in
the repository for review and is excluded from the delivered site. Progress uses
the decoded stage-source identity, independently of compression; a predecessor
whose only difference was its final newline retains all recorded checks.
The runtime pin table stores each length/hash pair once and derives the fixed
source and gzip paths from the exact table name. The build requires that same
path recipe and checks the expanded metadata against the source bodies. This
changes no data bytes or hashes. Complete source phrases take precedence over
the shared translation fallback; original owner, operation and storage guards
remain in the corresponding fan, enclosure, panel, top-hat and spool modules.

These additions describe the exact original CAD and pinned manual operations.
They do not resolve outstanding source intersections, receiver engagement,
threading, retention or continuous motion clearance, and do not certify the full
manual or a physically completed printer.
The [operation and delivery record](V0_MANUAL_OPERATION_DELIVERY.json) states the
current source identities, selected review scope and unresolved qualifications.

The actual-stage audit traverses imported source modules independently of its
already-hashed input cache. Every report must include exact hashes for all
eighteen known stage providers. Missing or changed provider pins reject the
release report even when its stage assertions passed. The
[source-closure record](V0_AUDIT_SOURCE_CLOSURE.json) preserves the distinct
runtime and audit identities; this adds no geometry or physical-fit claim.

The stock Mini Stealthburner sequence contains 41 reference operations, following
V0.2 pages 151–182 and r1 pages 157–188. Cowling, shuttle, midbody, guidler and
motor-plate preparation are separate views. Prepared spacers stay aside until
strain-relief installation. The three original fans have separate operations.
The two lower M3x10 screws join the midbody; the separate side M3x10 closes the
motor plate. Motor fixing starts with the round-hole screw, followed by the
curved-slot screw left loose for backlash adjustment. Front head installation
reuses the same two long M3x35 screws rather than introducing them twice.

These views preserve all 86 head-operation source leaves and the earlier
carriage/support/fastener references: 99 source occurrences in V0.2 and 100 in
r1. The support-omitted carriage display remains a stock companion; the removed
support is not exposed as another carriage. Model geometry, source positions,
hardware materials and source keys remain unchanged. The optional earlier-step
gray display also keeps reused current parts in their source colors.
LED and ADXL source supplements remain distinguished from manual instructions.
The washer, trimming jig and complete wiring are not separately established by
this export; the guide points to the official instructions instead of inventing
their geometry. Latch articulation, insertion, thread engagement, torque and
native-solid fit are not certified by these reference views. See the
[head operation review](V0_HEAD_ASSEMBLY_REVIEW.json) for exact source identities.

The rail-nut preparation stage follows page 18 of each pinned manual: all five
source carriers, each with its ten source nuts, are laid out in parallel for
inspection. Each complete group receives one temporary rigid transform. The
arrangement is labelled as a preparation display, rather than an installation
position or insertion path. No part is stretched, regenerated or substituted.

Pages 20–23 use the two Y-rail carriers; pages 24–26 use the two Z-rail carriers.
Prepared carriers for later rails are set aside until their receiving rail's
stage, including the fifth carrier at the X-rail stage (r1 page 119, V0.2 page
113). Their source inventory and individual preparation checkboxes remain
unchanged. They are not shown floating at future X/Z seats during Y-rail work.
Moving back to preparation restores the layout; leaving assembly mode restores
every original transform exactly. Crossing between the laid-out preparation
and installed positions frames the new space automatically; stage changes
within the same work area retain the reader's orbit. These rail assignments keep
their source keys and manual/model pins. Exact previous-stage progress migrates
while retaining individual source-part records; corrected grouped rail rows
require another check.

The Y/Z rail sequence has ten page-specific operations on pages 19–26:
cleaning and lubrication with captive carriages, carrier loading, rail centring,
end references, temporary retention and the original end stops. Each view
isolates the current source rail group; the earlier frame and unused carriers
remain set aside. The 38 mm Y and approximately 33 mm Z values are manual
references, not new measured acceptance of the source geometry.

The drawings on pages 21/25 show five M2x6 screws per rail. The source retains
ten per rail, following the fully populated option on page 18. All forty
original Y/Z screws remain identified. Upper Z stops appear on page 26; the
remaining lower stop appears on page 35. The top B crossmember belongs to the
following frame section, rather than the C-upright preparation on page 24.
The immediate previous progress identity retains head/XY and individual part
checks; only the four changed grouped rail/frame rows need another check.
No rail part is moved, regenerated or removed by this visibility policy.
Insertion, thread engagement, retention, torque and native contact stay separate.

The A/B drive operations follow pages 69–81. During each drive's preparation,
the viewer isolates only that source subassembly; the frame and previously
prepared drive are set aside. The sequence shows 6, 21, 29 and 37 cumulative
source items for each drive, then returns to the frame at the mounting step on
page 81. No modeled item is deleted, substituted or moved. The original
relative placements remain inspection states, rather than insertion animation.

The bearing-stack operation selects an underside camera view, following the
manual's upside-down assembly recommendation. The next motor operation returns
to an upright inspection view. Guidance distinguishes the 18 mm bearing stack,
0.5 mm shims, A pulley setting of 8.5 mm and B setting of 17.5 mm, inward motor
wires, and the front preloaded nuts versus rear threaded frame ends. Temporary
M3 retaining nuts mentioned by the manual are not invented as permanent CAD
parts. These are manual instructions, not measured acceptance of the source
geometry or a fastening/clearance certificate.

Changing between a drive work area, its underside view and the installed frame
automatically frames the relevant original parts. In particular, the mounting
step can focus both prepared drives while introducing its four original frame screws.
The four original frame mounting M3x35 screws per machine now belong to the
page-81 mounting operation, rather than the earlier bearing/motor preparation.
Stage IDs, model/manual receipts and the complete source inventory stay the same.
Progress from the exact previous stage document is migrated to this corrected
document with a visible notice. Its stage and individual source-part checks are
retained, and the old browser-storage entry remains available. Arbitrary stage
documents or different models/manuals are still rejected.

The idlers follow the separate preparation, mounting and cam-lock instructions
on pages 84–89. Each original seven-item subassembly is laid out upside down
with one rigid transform. The B assembly mounts first on the left; the prepared
A assembly is set aside until its right-side mounting step. Rear M3x35 screws
and cam locks are introduced separately. Returning to installation or leaving
assembly mode restores the original source transforms. A has the taller upper
printed section and lower bearing level; B has the shorter upper section and
higher bearings. The two bearing levels have separate side-view checks.

Four original M3x10 screws belong to the later upper side members, rather than
drive or idler preparation. After those two B profiles are installed (V0.2 pages
121–123, r1 pages 127–129), remove both original cam locks, fit the front screws,
refit the same locks, then fit the rear screws through the drive housings.
The locks remain identified while set aside. Part checks follow the same source
occurrences across these operations, and exact earlier progress records migrate
without marking the new operations complete. These displays do not certify
thread engagement, insertion paths or native-solid fit. See the
[idler operation review](V0_IDLER_ASSEMBLY_REVIEW.json) for source scope.

The stock bed carrier now follows the temporary states on pages 36–46:
right rear mount/chain-end preparation, F and G carrier construction, slot-nut
preloading, temporary rear-mount attachment, coplanarity inspection, removal,
Z-rail-block attachment and carrier refit. Removed original screws and the
carrier are set aside for reuse. They remain source references rather than new
parts. The T8 holder is prepared separately on page 92 and attaches to the G
extrusion on page 93. The two manual revisions retain their different Kirigami
and anti-backlash notes.

Parts used more than once offer an operation selector. Their global checkbox
stays with the same source occurrence across removal/refit; operation checks
remain independent. Stored items are labelled and cannot be newly checked or
focused as displayed geometry. The six new operations receive no fabricated
completion marks when exact old progress is migrated.

The manual specifies ten preloaded carrier nuts, while the original CAD cohort
has eleven occurrences. The close source pair remains distinct and its separate
purpose is unresolved. Use the manual quantity rather than the model count.
No source item is removed or substituted to resolve this difference. See the
[bed operation review](V0_BED_ASSEMBLY_REVIEW.json) for exact manual/source scope.
These are inspection views at original source locations, not insertion,
coplanarity measurement, fastening or native-fit certification.

The feet and Z-motor reference steps separate preparation from frame fixing.
Inlet-foot inserts and pads are prepared on page101; long corner screws and
rear-foot accents appear at their later mounting operations. The Z motor uses
its original motor-case screws separately from the four loose frame screws.
Later alignment references the same existing nuts and top holder screws.
The r1 fitting/bearing and switch operations are separate, while V0.2 retains
its own alignment instructions. The one-piece ECAS04 reference does not expose
its internal rubber removal, and bottom-position alignment is an instruction
rather than an animated source pose. See the [foot and Z-motor review](V0_FEET_ASSEMBLY_REVIEW.json).

XY preparation follows V0.2 pages 109–112 and r1 pages 115–118. Each side has
separate insert, upside-down bearing-stack, closing and internal-gap operations.
The insert body is prepared first and set aside while the other printed body,
two M3x25 screws, four F623 bearings, eight shims and original spacers are
stacked. Closing brings back the same body and inserts and adds its original
M2x10 self-tapping screw. The gap operation references the manual's 19 mm
between the inner printed faces. Source names and composite spacer leaves are
retained; purchased bearing internals are not invented as extra operations.

Each complete twenty-leaf joint receives one rigid inspection transform.
Prepared joints stay aside until the X-extrusion attachment operation, where
the original installation transforms return. Iso, Front and Top fit the
displayed assembly during manual mode. Automatic manual/part fitting clears
stale preset indicators. Ordinary machine presets keep their existing framing.
See the [XY preparation review](V0_XY_PREPARATION_REVIEW.json) for source and
inspection scope. The four 19 mm plane datums are not insert-depth, torque,
thread, continuous-trim, receiver-fit or whole-machine certification. No new
slot nuts, source geometry or installation registrations are added here.

Electronics follows V0.2 pages 185–190 and r1 pages 191–196. Thirteen
operations distinguish middle-panel alignment and six original preloaded M3
nuts, fan-mount inserts, two board-mount/clip pairs, board-hole alignment,
tape/cleats, mounting, each complete purchased board and its four original
self-tapping screws. The two clip screws per mount belong to mount preparation;
the four board screws appear only after that board. Prepared mounts, cleats and
fan parts remain set aside until their receiving operation. The r1 middle-panel
note keeps the manual's optional Bowden-extruder holes distinct.

The SKR Pico's 739 CAD leaves and the Pi's single composite leaf remain complete
purchased boards. They do not create soldering or PCB-disassembly instructions.
The selected CAD depicts the DIN branch; the manual's direct-tape alternative
does not silently replace it. Original electronics transforms are unchanged;
these inspection views do not simulate insertion, flipping the whole printer,
thread engagement or retention. See the [electronics source review](V0_ELECTRONICS_ASSEMBLY_REVIEW.json).

Exact older progress retains original part checks and unchanged stages. The
previous grouped panel/mount/board/fan completion marks require rechecking;
no new individual fastener check is invented.

Power and wiring uses thirteen page-specific reference operations on V0.2
pages 191–205 and r1 pages 197–211. The complete purchased supply and inlet
are inspected separately before their installation steps. Their existing source
frames return unchanged at the receiving step. The unchanged fan installation
stays between the supply and mains instructions. AC/protective-earth/DC,
head devices, A/B/Z/E motors, the actual 739-leaf SKR Pico and Pi communication
choices have separate references. The r1 filament-sensor note is source-specific.
Current and reused parts retain source materials with earlier-step gray enabled.

The source supply position has an unresolved 0.8 mm frame gap versus the manual's
1–2 mm instruction. Adhesive versus drilled/screwed mounting, inlet snap-in
retention, terminal-guard holding, connectors, wire routes and electrical
checks remain unqualified. Displayed source positions are not a clearance,
retention or electrical-safety certificate. No insertion path is invented.
Older progress keeps individual source keys and unaffected stage records;
only the expanded grouped power rows need checking again.

The original-source reference metadata retains VoronDesign attribution and the
GPL-3.0 source terms below. The exact raw JSON is build-only. The approved builder
verifies its separate source pin and emits a deterministic, lossless gzip whose
encoded and decoded hashes are checked by the production loader. A failed load
restores the prior configuration and can be retried. Publication also requires
both actual GLBs through that received-reference path, independent source-owner
and operation masks, reversed visits, three separate palettes, visibility-failure
rollback, and complete frame/material/geometry/visibility restoration. These
software and display checks do not resolve the native mounting findings.

| Version | Pinned source revision | Official manual |
| --- | --- | --- |
| V0.2 | `a4d02db92a7dd71e8f2c72d6f74f6bc3b9d020c8` | [V0.2 manual](https://raw.githubusercontent.com/VoronDesign/Voron-0/a4d02db92a7dd71e8f2c72d6f74f6bc3b9d020c8/Manuals/VORON_V0.2_Assembly_Manual.pdf), 246 pages |
| V0.2r1 | `a53fc87562fd630c846af38d7de850c894dc3d85` | [V0.2r1 manual](https://raw.githubusercontent.com/VoronDesign/Voron-0/a53fc87562fd630c846af38d7de850c894dc3d85/Manuals/VORON_V0.2r1_Assembly_Manual.pdf), 253 pages |

The manuals, native source CAD and exports belong to [VoronDesign/Voron-0](https://github.com/VoronDesign/Voron-0), under its [GPL-3.0 license](https://github.com/VoronDesign/Voron-0/blob/a53fc87562fd630c846af38d7de850c894dc3d85/LICENSE). Model, manifest and manual hashes are pinned in [V0_ASSEMBLY_STAGES.json](../site/V0_ASSEMBLY_STAGES.json). Stage assignments use exact native occurrence keys. Missing, duplicated, unknown or unassigned parts fail validation.

The existing stock carriage model omits its built-in print support. Its display replacement follows the source carriage's stage; hidden support geometry stays hidden. Native CAD alternatives and supplements are called out in the stage notes. A manual instruction without corresponding source geometry remains a text-only step.

The displayed V0.2r1 uses the runout-sensor rear foot and the V0 display. Its plain rear foot, matching fasteners/accent and headless skirt insert are excluded from the display because they occupy the same native seats. V0.2 also excludes the headless insert when displaying the screen. This is a viewer selection of source alternatives. All alternative leaves remain in the stage inventory.

Preloading instructions stay on their manual pages. Twenty source frame-slot nuts per version appear in 3D only when their receiving extrusion is shown, preventing isolated nuts in earlier steps. Their exact native source keys and receiving members are recorded in `seat_display_dependencies`; stage validation rejects a nut assigned before its receiving member. All source leaves remain assigned exactly once.

Publication runs `audit_v0_assembly_assets.mjs` on both decoded stock GLBs with the production adapters, stage controller and support-omitted carriage. It exercises all forward and reverse stages, intermediate jumps and leaving/re-entering the view. At preparation it checks proper rigid group transforms, parallel separated rows and the unchanged relative matrices of every carrier and its ten nuts. Idler and XY preparation also require one rigid transform for every original part of each complete cohort, with exact source restoration outside those inspection displays. Geometry, materials and source identities remain unchanged throughout. Source-executed UI tests separately check locking, rollback, progress migration and configuration restoration. Preparation policies also have source-identity, external-transform and partial-failure rollback regressions.

The alternative-selection regression also moves every axis through minimum, maximum, intermediate and reversed poses, then resets the native assembly. The excluded alternatives must remain hidden. Motion may rebuild flexible meshes; their geometry content, source transforms and materials must return to the reference state.

Native-solid review confirmed the overlapping foot/display alternatives and four r1 insert/carrier pairs by their pilot axes and contact geometry. It does not classify every source contact: 99 V0.2 and 90 r1 positive-contact candidates in the retained native inventory remain held, together with four invalid Boolean results and one unresolved motor/mount operation per model. These inventory counts do not describe simultaneous display contacts. The original support-bearing carriage/Motor Plate pair is not displayed together. Insert/pilot engagement is recorded separately from unintended body overlap. No insertion or folding path is certified by this static view.

These automated checks concern displayed geometry and software state. Manual diagram review, native-solid contact classification, continuous assembly paths and physical build fit are separate scopes. Retaining an author's native pose does not certify every source contact or assembly path.

The V0.2r1 page 111 alignment step follows the two diagrams in order: tighten
the four M3x8 motor-to-frame screws first, then re-tighten or reinsert the two
top M3x12 nut-holder screws loosened on page 110. Keep the bed at its lowest
position during this procedure. The V0.2 page 106 procedure remains separate.
Progress from the immediately preceding guide retains individual source-part
checks and unchanged stages; only the r1 final alignment step needs a fresh
check after this instruction correction. This does not certify modeled thread
engagement, free travel or native-solid clearance.

The preparation references now separate printed-part settings and quantities, fastener
identification, blind joints, tools, access-hole preparation and profile drawings.
Before their respective sections, the guide also links directly to the stacked
belt-path diagram and the revision-specific top-hat profile reference. V0.2 uses
J/K labels there; V0.2r1 uses B/J. These text-only references add no geometry or
assumed drilled holes and leave every original source assignment unchanged.
The final documentation reference points to the official software/startup page;
its check is separate from commissioning the physical printer. Exact previous
progress retains all original stage/part checks and leaves the nine new references
unchecked.

The belt-path, top-hat profile and startup references can frame the currently
visible assembly when the reference introduces no source parts. The focus
control names that context explicitly; source ownership and geometry stay
unchanged.
