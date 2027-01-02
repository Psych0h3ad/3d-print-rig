# Motion preview images

The [printer gallery](../site/viewer/machines.html) links to four independent studies in the [motion viewer](../site/references/motion.html). Each thumbnail renders the corresponding public model in its initial pose with studio lighting. The original machine registrations and installation options are separate.

The [assembly files and conversion notes](https://github.com/Psych0h3ad/3d-print-rig-community-models/tree/ea5623d569146445dc352808bdb95120e0757948/motion-v1) give the source revisions. The gallery images retain the individual terms below.

- [Duender](https://github.com/Irbis3D/Duender/tree/18d238559c5dcad91d79ddb36cc096e786cceddb) by Sergei Irbenek (Irbis3D), [GPL version 2](https://github.com/Psych0h3ad/3d-print-rig-community-models/blob/ea5623d569146445dc352808bdb95120e0757948/motion-v1/COPYING). The MGN9H view shows the frame and axes. The MGN12H view shows the axis assemblies. [Source kits, placements and conversion scripts](https://github.com/Psych0h3ad/3d-print-rig-community-models/tree/ea5623d569146445dc352808bdb95120e0757948/motion-v1/source).
- [Delta Flyer Refit](https://www.printables.com/model/1327596-delta-flyer-3d-printer/files) by Rolohaun Design and Kanrog, [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
- [BabyBelt](https://github.com/RobMink/Babybelt/tree/49f0c6f97736a6ab4561d0bf8e321e0d6e24f952) by Rob Mink (Printcepts), [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). The image includes the viewer's unit corrections to four parent frames.

When an assembly changes, render a new 640 × 480 WebP from its pinned GLB and motion data. Retain all visible parts and check the displayed model before updating the image digest in the gallery and the source pins in the motion reference regression.

## Editing a motion model

Use **Parts & color** to choose a group or select a single occurrence on the model. Search accepts CAD names, occurrence numbers and STEP body numbers. A color or removal applies to the selected occurrence or, with **Whole group** selected, to every part in that group. Restoring a part keeps its custom color. Undo and redo cover removals, colors and checks.

**Assembly** reveals one more CAD group at a time. Earlier parts can appear in gray. Checkmarks are independent of visibility and can be recorded per occurrence or per group. The groups provide a visual review sequence only. They do not specify fastener order, validate interference or simulate removing a load-bearing part. The original motion plan still drives the entire assembly.

**Save build** downloads a version 2 JSON file with the configuration, checks, view, pose and motion program. **Load build** requires the same machine, model digest and motion plan. Earlier pose files open with the original parts and colors and no checks. Switching between the four models retains edits in the current page. Save to a file before reloading the page or changing languages.
