import {printedModSources} from './printed-mod-sources.mjs?v=969b737e9e5e40ac8517';
import {beginModelLoading,readModelBytes} from './model-progress.mjs?v=beaef781095b6f56b290';

// These independent originals stay on the authors' pinned revisions. They have
// no assembly transform, installation ID or implied connection to a machine.
const vu=(name,credit,guide)=>[name,credit,'VoronDesign/VoronUsers','8e5067f4f6457da8a552983dd210ec48c40be2ca','LICENSE.md',guide];
const projects={
 reaper:['Reaper','APD-Machines · KrauTech','APDMachine/Reaper','7607b2e5f765c82aa91b6a85b4b7342aecc62bd1','LICENSE'],
 ab_bn:['AB-BN','Badnoob · Afterburner by Voron Design','VoronDesign/VoronUsers','8e5067f4f6457da8a552983dd210ec48c40be2ca','LICENSE.md'],
 voron_m4:['VORON M4','Voron Design','VoronDesign/Mobius-Extruder','81650d7b63a8b68385243514b2eaf618c75536c7','LICENSE'],
 goshxtruder:['GoshXtruder-3DP','Myo (Myo-3dp)','Myo-3dp/GoshXtruder-3DP','cb1fb85417dd71067e7347638dbdcc204cc48309','LICENSE'],
 mini_lgx:vu("Mini After-LGX Lite · V0.1","Bondtech · Olof Ogland, Nemgrea, DaveR, JosAr, jlas1","printer_mods/Bondtech/Mini-After-LGX-Lite/README.md"),
 dragon_v0:vu("V0 Dragon · M2.5×8","Nashuar","printer_mods/Nashuar/V0_Dragon_ToolheadStockScrews/README.md"),
 nova_ab:vu("Afterburner Nova v1.1","beaugalbraith","printer_mods/beaugalbraith/Nova_Printhead/README.md"),
 sb_rapido:vu("StealthBurner Rapido UHF","bythorsthunder · Voron Design RC1","printer_mods/bythorsthunder/Stealthburner_Rapido_Uhf/README.md"),
 ab_bmo:vu("Afterburner Dragonfly BMO","christophmueller","printer_mods/christophmueller/Phaetus_Dragonfly_BMO_Afterburner/README.md"),
 sb_crazy_dragon:vu("StealthBurner Crazy Dragon","eamars · Voron Design RC1, chestwood96","printer_mods/eamars/stealthburner_crazy_dragon_toolhead/README.md"),
 sb_crazy_mozzie:vu("StealthBurner Crazy Mozzie HF","gauravmm","printer_mods/gauravmm/crazy_mozzie_cw2/README.md"),
 sb_zodiac:vu("StealthBurner Zodiac BMO","muradir · Voron Design, Zodiac3D","printer_mods/muradir/Zodiac_BMO_Stealthburner_Toolhead/README.md"),
 ab_turbo:vu("Afterburner Turbo","maximilian-foerg","printer_mods/maximilian-foerg/AB_Turbo_Mod/README.md"),
 sb_lizard:vu("StealthBurner Red Lizard K1 UHF","Liselotte111","printer_mods/Liselotte111/Red_Lizard_K1_UHF/readme.md"),
 sb_ender:vu("StealthBurner Ender 3","strayr · Voron Design RC1","printer_mods/strayr/stealthburner_creality_toolhead/README.md"),
 pocketwatch_17:vu("V0 Pocketwatch NEMA 17","GSL12 · Voron Design","printer_mods/GSL12/pocketwatch_nema17/Readme.md"),
 lgx_chain:vu("LGX Lite · X carriage","Mrgl-Mrgl","printer_mods/Mrgl-Mrgl/LGX_Lite_Mount/README.md"),
 sherpa_dd:vu("V0 Sherpa Mini Direct Drive","kirby · Sherpa Mini by Annex Engineering","printer_mods/kirby/v0_sherpa_mini_direct_drive/README.md"),
 jetpack_v0:vu("V0 Jetpack 1515","tameike","printer_mods/tameike/Jetpack_V0/Readme.md"),
 miniab_strain:vu("Mini Afterburner strain relief","Andre","printer_mods/Andre/Mini_Afterburner_Strain_Relief/README.md"),
 sb_cw1_pcb:vu("StealthBurner CW1 PCB cover","wile-e1","printer_mods/wile-e1/Stealthburner_CW1_PCB_Cover/README.md"),
 lgx_can:vu("LGX Lite side CAN","falo","printer_mods/falo/lgx_lite_side_can/README.md"),
 fannypack:vu("V0 FANnypack Zero","3dpandme","printer_mods/3dpandme/Fannypack_zero/README.md"),
 tophat_filter:vu("V0 Tophat exhaust filter","DaGrooch13","printer_mods/DaGrooch13/Tophat_Exhaust_Filter/README.md"),
 ellis_fan:vu("Ellis V2.4 bed fan","Ellis","printer_mods/Ellis/Bed_Fans/README.md"),
 v24_exhaust:vu("V2.4 exhaust adapter","chri.kai.in","printer_mods/chri.kai.in/Exhaust_Adapter_100mm/ReadMe.md"),
 hepa_exhaust:vu("120 mm HEPA exhaust","dePrintinator","printer_mods/dePrintinator/HEPA_Filter_Exhaust/README.md"),
 duct_120:vu("V2.4 120 mm exhaust duct","hergtoler","printer_mods/hergtoler/exhaust_120mm_duct/README.md"),
 sw_dual_fan:vu("Switchwire twin 60 mm fans","maximilian-foerg · csch0","printer_mods/maximilian-foerg/VSW_Double_60mm_Fan_Mount/README.md"),
 refill_please:vu("RefillPlease · V2.4","JD","printer_mods/JD/RefillPlease/Readme.md"),
 miniab_pinda:vu("Mini Afterburner PINDA","MrDespair","printer_mods/MrDespair/MiniAB_Pinda/readme.md"),
 runout_unklicky:vu("Runout UnKlicky","chirpy · chestwood96, majarspeed, jlas1, al3ph","printer_mods/chirpy/RunoutUnklicky/README.md"),
 sw_crtouch:vu("Switchwire StealthBurner CR Touch","prasadp4009 · Voron Design","printer_mods/prasadp4009/SW_SB_CRTouch/README.md"),
 btt_sensor:vu("BTT Smart Filament Sensor","Empusas","printer_mods/Empusas/BTT_Filament_Motion_Sensor_Mount/README.md"),
 ab_precision:vu("Precision A/B drives","Badnoob","printer_mods/Badnoob/Precision_AB_Drive/readme.md"),
 ge5c:vu("V2.4 GE5C Z joints","hartk1213","printer_mods/hartk1213/Voron2.4_GE5C/readme.md"),
 sw_tension:vu("Switchwire Y belt tensioner","Mckurt","printer_mods/Mckurt/Switchwire_Y_Belt_Tensioner/Readme.md"),
 mantis_5015:vu("Mantis Dual 5015 · V2.4","Long (mandryd), Annex Engineering (Quickdraw Probe, Sherpa Mini), JosAr (gantry dock), Woenn and Netweaver (brace concepts)","printer_mods/Long/Mantis_Dual_5015/readme.md"),
 loudowl:vu("LoudOwl dual 5015 · Fan housing","Baltojikale (LoudOwl aka Stabby), VoronDesign (Afterburner)","printer_mods/Baltojikale/LoudOwl_aka_Stabby/README.md"),
 lgx_dual_rail:vu("V0.1 LGX · Dual rail carriage","MikesMods, Bondtech (LGX), VoronDesign (V0.1)","printer_mods/MikesMods/LGX_mount_for_V0.1_with_2nd_X_rail/README.md"),
 lgx_covers:vu("Afterburner LGX · Cover set","geoffreyyoung, Nemgrea (LGX mounts), craxoor (PCB cover inspiration), VoronDesign (Afterburner)","printer_mods/geoffreyyoung/lgx/README.md"),
 vu_sammynorway_lgx_stealthburner_connector_cover:vu("Stealthburner LGX Connector Cover","sammynorway, craxoor (Afterburner PCB Cover), VoronDesign (Stealthburner)","printer_mods/sammynorway/LGX-stealthburner-connector-cover/README.md"),
 vu_hhammarstrand_afterburner_connector_cover_42sth20_1004as:vu("Switchwire LDO-42STH20-1004AS2 Cover","hhammarstrand, VoronDesign (Switchwire Afterburner)","printer_mods/hhammarstrand/afterburner_connector_cover_42STH20-1004AS/README.md"),
 vu_arkeet_magnet_fan_cover:vu("Afterburner Magnetic Hotend Fan Cover","arkeet (inspired by ModCables101)","printer_mods/arkeet/magnet-fan-cover/README.md"),
 vu_jappaj_fansaver:vu("V0.1 Mini Afterburner FanSaver","jappaj (MiniAB FanSaver)","printer_mods/jappaj/FanSaver/README.md"),
 boxturtle:["BoxTurtle V1.1 · Feed modules","Armored Turtle","ArmoredTurtle/BoxTurtle","1fc4b19c7b252addc492e818803caa12c3cd38c0","LICENSE.md","README.md"],
 vu_nomsplease_v0_pocket_watch_rear_relocation:vu("Voron V0 Pocket Watch Rear Mount","Nomsplease, VoronDesign (Pocket Watch)","printer_mods/Nomsplease/V0_pocket_watch_rear_relocation/README.md"),
 vu_elcrni_trident_internal_spool_holder:vu("Trident 300 & 350 Internal Spool Mount","elcrni","printer_mods/elcrni/Trident_Internal_Spool_Holder/README.md"),
 vu_loganfraser_horseshoespoolholder:vu("Horseshoe Spool Holder for Voron","LoganFraser","printer_mods/LoganFraser/HorseshoeSpoolHolder/readme.md"),
 vu_al3ph_filament_runout:vu("FilamentDet Runout Sensor Housing","al3ph","printer_mods/al3ph/filament_runout/README.md"),
 vu_bobbleheed_filament_runout:vu("Bowden Retainer Runout Sensor Housing","bobbleheed","printer_mods/bobbleheed/Filament_Runout/README.md"),
 vu_bladescraper_designs_cornerpanel_spoolholder:vu("V0.2 Rear Corner Spool Holder","BladeScraper-Designs","printer_mods/BladeScraper-Designs/CornerPanel_SpoolHolder/readme.md"),
 vu_bladescraper_designs_horizontal_spool_holder:vu("V2.4 Top Rail Spool Holder","BladeScraper-Designs (VoronDesign stock holder)","printer_mods/BladeScraper-Designs/Horizontal-Spool-Holder/readme.md"),
 vu_bluebear_bowden_fence:vu("V0.2 Bowden Tube Fence","BlueBear","printer_mods/BlueBear/Bowden_Fence/README.md"),
 vu_galvanic_bowden_tube_guide:vu("Swivel Bowden Tube and CAN Bus Guide","Galvanic","printer_mods/Galvanic/Bowden_Tube_Guide/Readme.md"),
 vu_jasrags_sw_fee_slot_filament_passthrough:vu("Switchwire Reverse Bowden Feed Slot","Jasrags (VoronDesign Switchwire feed slot)","printer_mods/Jasrags/sw_fee_slot_filament_passthrough/README.md"),
 vu_kiloqubit_v0_reverse_bowden_mount:vu("V0 Reverse Bowden Mount","KiloQubit","printer_mods/KiloQubit/V0_reverse_bowden_mount/README.md"),
 vu_henrikssn_parametric_spool_holder:vu("Voron Parametric Spool Holder","henrikssn","printer_mods/henrikssn/parametric_spool_holder/README.md"),
 tap_r8:["Voron Tap R8","Voron Design","VoronDesign/Voron-Tap","29e900094a0f094aad88493c76ec5a6d39f94812","LICENSE","README.md"],
 klicky_v2:vu("Klicky Probe v2","JosAr (jlas1), oc_geek, TurBoxxs. Inspiration from Quickdraw (Annex Engineering), Euclid Probe (nionio6915) and early work by Mental.","printer_mods/JosAr/Klicky-Probe/README.md"),
 vu_polar_ted_v0_1_its_not_a_sexbolt_switch:vu("V0.1 Nozzle-Actuated Z Endstop","Polar-Ted, hartk1213 (SexBolt Z Endstop), Dingushippo (alternate washer placement)","printer_mods/Polar-Ted/V0.1_Its_Not_a_Sexbolt_switch/README.MD"),
 vu_hartk1213_voron2_4_y_endstop_relocation:vu("V2.4 A-Drive Y Endstop Relocation","hartk1213, arkeet (MGN12 toolhead X endstop)","printer_mods/hartk1213/Voron2.4_Y_Endstop_Relocation/README.md"),
 vu_andre_mini_afterburner_adxl345_mount:vu("Mini Afterburner ADXL345 Mount","Andre","printer_mods/Andre/Mini_Afterburner_ADXL345_Mount/README.md"),
 vu_3dpandme_thermistor_holder_zero:vu("Voron V0 Extended Thermistor Holder","3dpandme, remixed from samwiseg0's extrusion thermistor mount","printer_mods/3dpandme/Thermistor_holder_zero/README.md"),
 vu_bladescraper_designs_microswitch_pod_with_conector:vu("V2.4 JST-XH Microswitch Pod","BladeScraper-Designs","printer_mods/BladeScraper-Designs/Microswitch_Pod_With_Conector/readme.md"),
 vu_padok_chain_anchor_adxl345_mount:vu("Afterburner ADXL345 Chain Anchor","padok, Voron Design (Afterburner chain anchor)","printer_mods/padok/chain_anchor-ADXL345_mount/README.md"),
 vu_teookie_ab_dial_indicator_mount:vu("Afterburner Dial Indicator Mount","teookie","printer_mods/teookie/AB_dial_indicator_mount/readme.md"),
 vu_al3ph_pl05_mount:vu("V0.2 PL05N2 Magnetic Probe Mount","al3ph","printer_mods/al3ph/pl05_mount/README.md"),
 vu_arkeet_dti_mount:vu("Afterburner Dial Test Indicator Mount","arkeet","printer_mods/arkeet/dti-mount/README.md"),
 vu_ferdi360_2_4_bedfan_backplates:vu("Voron 2.4 Bed Fan Backplates","Ferdi360","printer_mods/Ferdi360/2.4_Bedfan_Backplates/README.md"),
 vu_see1807_voron_v0_exhaust_and_led_mod:vu("Voron V0 TopHat Exhaust and LED Mounts","See1807","printer_mods/See1807/Voron_V0_Exhaust_and_LED_Mod/README.md"),
 vu_stvptrsn_side_fan_support_no_tape:vu("V2.4 Tape-Free 60 mm Side Fan Mount","StvPtrsn","printer_mods/StvPtrsn/Side_Fan_Support_No_Tape/README.md"),
 vu_khay_v2_200_4020_electronics_fan:vu("V2 200 mm Electronics Fan Skirt (4020)","khay (based on Voron Design side fan support)","printer_mods/khay/V2-200_4020_Electronics_Fan/README.md"),
 vu_obomaker3d_c17_ext_cartridge:vu("C17-EXT HEPA and Carbon Cartridge","OboMaker3D (C17-EXT), Voron Dev Team (acknowledged)","printer_mods/OboMaker3D/C17-EXT-CARTRIDGE/Readme.md"),
 vu_falo_magnetic_grill_cover:vu("V2.4 Magnetic Exhaust Grille Cover","falo (feedback from Lanman1)","printer_mods/falo/magnetic_grill_cover/README.md"),
 vu_42bios_exhaust_filter_housing_side:vu("V2.4 Side-Port G1/8 Exhaust Housing","42bios","printer_mods/42bios/exhaust_filter_housing_side/README.md"),
 vu_zzp8202_double_gear_ratio_z:vu("V2.4 8:1 Z Drive With GE5C Joints","ZZP8202","printer_mods/ZZP8202/Double_GEAR_ratio_Z/README.md"),
 vu_nhchiu_v0_1_movable_pulley_z:vu("V0.1 Movable Pulley Z Drive","nhchiu, Voron Design (M4 gear), zalupa (Kirigami adapter), christophmuellerorg (Kirigami bed), theFPVgeek and MathematicalPotato (prior designs)","printer_mods/nhchiu/V0.1_Movable_Pulley_Z/README.md"),
 vu_ruiqimao_v0_2_mgn9c_x:vu("V0.2 MGN9C X Axis","ruiqimao","printer_mods/ruiqimao/V0.2_MGN9C_X/README.md"),
 vu_phalanx_other_v2_idlers:vu("V2.4 Wide Toolhead Front Idlers","Phalanx, Voron Design (V2.4 lower Z belt clip)","printer_mods/Phalanx/Other-V2-Idlers/README.md"),
 vu_dr_info_v2_4_z_drive_motor_tensioner_mod:vu("V2.4 Braced Z Drive Motor Tensioner","Dr-Info (maintainer), edwardyeeks (original), skohls (V2.4r2 plates), Team Dropbear","printer_mods/Dr-Info/V2.4_z_drive_motor_tensioner_mod/README.md"),
 vu_ellis_short_z_joints:vu("V2.4 Short Z Joints","Ellis","printer_mods/Ellis/Short_Z_Joints/README.md"),
 vu_spaghetti_bolognese_z_drive_motor_mount:vu("V2.4 Z Motor Mount With Tensioner","Spaghetti-Bolognese","printer_mods/Spaghetti-Bolognese/Z_drive_motor_mount/README.md"),
 vu_arkeet_mgn12:vu("V2.4 Single MGN12H X Axis","arkeet, joshmurrah, hartk","printer_mods/arkeet/mgn12/README.md"),
 vu_buzzdalf_ytension:vu("Ender 3 Switchwire Y Belt Tensioner","buzzdalf, Gizzle (Ender 3 Pro Switchwire conversion)","printer_mods/buzzdalf/ytension/README.md"),
 vu_yenda_vsw_more_robust_belt_paths:vu("Switchwire XZ Belt Alignment Mounts","yenda, Hymness1 (frame alignment note)","printer_mods/yenda/vsw_more_robust_belt_paths/readme.md"),
 vu_tallman5_z_locks:vu("V2.4 Z Locks for Gantry Assembly","tallman5","printer_mods/tallman5/z-locks/readme.md"),
 vu_itzo1978_pei_stop:vu("V2.4r2 PEI Sheet Stops","Itzo1978","printer_mods/Itzo1978/PEI_Stop/README.md"),
 vu_majarspeed_hartk_mount_galileo:vu("Galileo Hartk Toolhead PCB Mount","Majarspeed, hartk1213 (Afterburner Toolhead PCB)","printer_mods/Majarspeed/Hartk_Mount_Galileo/README.md"),
 vu_falo_toolhead_pcb_to_can:vu("Afterburner PCB to CAN Board Mount","falo, VoronDesign (Afterburner Toolhead PCB), bondus (Huvud), Mellow (FLY-SHT42), hartk1213 (Galileo body)","printer_mods/falo/toolhead_pcb_to_can/README.md"),
 vu_samwiseg0_ab_plug_microfit_1x4:vu("Voron 2.4 A/B Motor Micro-Fit 1x4","samwiseg0, Rama (Ramalama2, Voron-2-Mods)","printer_mods/samwiseg0/ab_plug_microfit_1x4/README.md"),
 vu_mapleleafmakers_umbilical_collar:vu("Voron V0 Adjustable Umbilical Collar","MapleLeafMakers","printer_mods/MapleLeafMakers/Umbilical_Collar/README.md"),
 vu_minsekt_rear_umbilical:vu("V2.4 Rear Umbilical & Y Endstop Mount","Minsekt, based on Selliot79's umbilical design with hartk1213's Y endstop position","printer_mods/Minsekt/Rear_Umbilical/README.md"),
 vu_dr_info_lever_connector_mount_side_fan_support:vu("V2.4 & Trident Lever Connector Mount","Dr-Info","printer_mods/Dr-Info/Lever_Connector_Mount_Side_Fan_Support/README.md"),
 vu_iakabos_v0_beltchain:vu("V0 Z Cable Belt Chain","Iakabos, Tinpec (stock chain)","printer_mods/Iakabos/V0_beltchain/README.md"),
 vu_alexandert_moss_270_clamping_hinges:vu("V2.4 270° Clamping Door Hinges","AlexanderT-Moss (based on chrisrgonzales' 270° hinge)","printer_mods/AlexanderT-Moss/270-Clamping-Hinges/README.md"),
 vu_msiemons_tophathingev0_1:vu("V0 Top Hat Hinges","MSiemons","printer_mods/MSiemons/TophatHingeV0.1/readme.md"),
 vu_printopal_magnetic_top_panel:vu("V1.8 and V2.4 Magnetic Top Panel","Printopal","printer_mods/Printopal/Magnetic_top_panel/readme.md"),
 vu_sjack1209_fridge_door_light_switch:vu("V2.4 and Trident Door Switch Mount","Sjack1209","printer_mods/Sjack1209/Fridge_Door_Light_Switch/README.md"),
 vu_zzp8202_pull_out_electrical_store:vu("V2.4r1 350 mm Electronics Drawer","ZZP8202","printer_mods/ZZP8202/Pull-out_electrical_store/README.md"),
 vu_baccula_revo_skirt_nozzle_holder:vu("V2.4 350 Revo 4-Nozzle Skirt","baccula (remix of Andre's Revo_Nozzle_Skirt_Trident)","printer_mods/baccula/revo_skirt_nozzle_holder/README.md"),
 vu_andre_v0_neopixel_front_bed_mount:vu("V0.1 NeoPixel Front Bed Mount","Andre","printer_mods/Andre/V0_Neopixel_Front_Bed_Mount/README.md"),
 vu_kenadydwag44_sw_lightbar:vu("Switchwire LED Light Bar","KenadyDwag44","printer_mods/KenadyDwag44/sw_lightbar/README.md"),
 vu_koios_v0_c920_tophat_mount:vu("V0 Logitech C920 Top Hat Mount","Koios","printer_mods/Koios/V0_C920_Tophat_Mount/README.md"),
 vu_mapleleafmakers_matchstick_diffusers:vu("V0 Matchstick LED Mounts & Diffusers","MapleLeafMakers (Voron Design's Daylight on a Matchstick and Rainbow on a Matchstick)","printer_mods/MapleLeafMakers/Matchstick_Diffusers/README.md"),
 vu_reemuson_sw_cyd_screen_case:vu("Switchwire CYD Screen Case","Reemuson (CYD-Klipper and Cheap Yellow Display)","printer_mods/Reemuson/SW_CYD_Screen_Case/README.md"),
 vu_ademuri_lights_camera_voron:vu("V0.1 LED Strip and Pi Camera Rails","ademuri","printer_mods/ademuri/Lights_Camera_Voron/README.md"),
 vu_chri_kai_in_angry_cam_usb:vu("V2.4 Angry CAM USB V2.0 Mount","chri.kai.in","printer_mods/chri.kai.in/Angry_CAM_USB/ReadMe.md"),
 vu_hartk1213_voron0_2_2_8_wavesharedisplay:vu("V0.2 Waveshare 2.8-inch DSI Mount","hartk1213 (mount testing by DragonKitty)","printer_mods/hartk1213/Voron0.2_2.8_WaveshareDisplay/README.md"),
 vu_requ1em00_kirigami_led_bed_front:vu("V0 Kirigami LED Bed Front","reQu1em00 (Kosh42EFG's bed front for christophmuellerorg's Kirigami Bed)","printer_mods/reQu1em00/Kirigami_LED_Bed_Front/README.md"),
 lineux_hotswap:['Lineux Hotswap','3dfiyMyLife','3dfiyMyLife/Lineux-Hotswap','f39bc28c4a563cfc3b396459e01b48810812492f','LICENSE','STLs/README.md'],
 piro_air02:['PIRO-AIR02','ONBOX_CREATIONS','VcikeyTheCoder/PIRO-AIR02','69efcd0ef65a26cd0f54bbc2fc14dd6a6d581903','LICENSE','README.md'],
};
const topics={
 head:["reaper","ab_bn","mini_lgx","dragon_v0","nova_ab","sb_rapido","ab_bmo","sb_crazy_dragon","sb_crazy_mozzie","sb_zodiac","ab_turbo","sb_lizard","sb_ender","mantis_5015","loudowl","lgx_dual_rail","lgx_covers","vu_sammynorway_lgx_stealthburner_connector_cover","vu_hhammarstrand_afterburner_connector_cover_42sth20_1004as","vu_arkeet_magnet_fan_cover","vu_jappaj_fansaver","lineux_hotswap","piro_air02"],
 feed:["voron_m4","goshxtruder","pocketwatch_17","lgx_chain","sherpa_dd","jetpack_v0","refill_please","runout_unklicky","btt_sensor","boxturtle","vu_nomsplease_v0_pocket_watch_rear_relocation","vu_elcrni_trident_internal_spool_holder","vu_loganfraser_horseshoespoolholder","vu_al3ph_filament_runout","vu_bobbleheed_filament_runout","vu_bladescraper_designs_cornerpanel_spoolholder","vu_bladescraper_designs_horizontal_spool_holder","vu_bluebear_bowden_fence","vu_galvanic_bowden_tube_guide","vu_jasrags_sw_fee_slot_filament_passthrough","vu_kiloqubit_v0_reverse_bowden_mount","vu_henrikssn_parametric_spool_holder"],
 probe:["miniab_pinda","sw_crtouch","tap_r8","klicky_v2","vu_polar_ted_v0_1_its_not_a_sexbolt_switch","vu_hartk1213_voron2_4_y_endstop_relocation","vu_andre_mini_afterburner_adxl345_mount","vu_3dpandme_thermistor_holder_zero","vu_bladescraper_designs_microswitch_pod_with_conector","vu_padok_chain_anchor_adxl345_mount","vu_teookie_ab_dial_indicator_mount","vu_al3ph_pl05_mount","vu_arkeet_dti_mount"],
 air:["fannypack","tophat_filter","ellis_fan","v24_exhaust","hepa_exhaust","duct_120","sw_dual_fan","vu_ferdi360_2_4_bedfan_backplates","vu_see1807_voron_v0_exhaust_and_led_mod","vu_stvptrsn_side_fan_support_no_tape","vu_khay_v2_200_4020_electronics_fan","vu_obomaker3d_c17_ext_cartridge","vu_falo_magnetic_grill_cover","vu_42bios_exhaust_filter_housing_side"],
 motion:["ab_precision","ge5c","sw_tension","vu_zzp8202_double_gear_ratio_z","vu_nhchiu_v0_1_movable_pulley_z","vu_ruiqimao_v0_2_mgn9c_x","vu_phalanx_other_v2_idlers","vu_dr_info_v2_4_z_drive_motor_tensioner_mod","vu_ellis_short_z_joints","vu_spaghetti_bolognese_z_drive_motor_mount","vu_arkeet_mgn12","vu_buzzdalf_ytension","vu_yenda_vsw_more_robust_belt_paths","vu_tallman5_z_locks","vu_itzo1978_pei_stop"],
 wire:["miniab_strain","sb_cw1_pcb","lgx_can","vu_majarspeed_hartk_mount_galileo","vu_falo_toolhead_pcb_to_can","vu_samwiseg0_ab_plug_microfit_1x4","vu_mapleleafmakers_umbilical_collar","vu_minsekt_rear_umbilical","vu_dr_info_lever_connector_mount_side_fan_support","vu_iakabos_v0_beltchain"],
 case:["vu_alexandert_moss_270_clamping_hinges","vu_msiemons_tophathingev0_1","vu_printopal_magnetic_top_panel","vu_sjack1209_fridge_door_light_switch","vu_zzp8202_pull_out_electrical_store","vu_baccula_revo_skirt_nozzle_holder"],
 light:["vu_andre_v0_neopixel_front_bed_mount","vu_kenadydwag44_sw_lightbar","vu_koios_v0_c920_tophat_mount","vu_mapleleafmakers_matchstick_diffusers","vu_reemuson_sw_cyd_screen_case","vu_ademuri_lights_camera_voron","vu_chri_kai_in_angry_cam_usb","vu_hartk1213_voron0_2_2_8_wavesharedisplay","vu_requ1em00_kirigami_led_bed_front"]
};
const topicNames=['すべての項目','ツールヘッド','フィラメント供給経路','マウント・センサー','冷却','ベッド・ガントリー','配線・基板','外装・ドア','照明と表示'];
export function printedTopics(){
 return ['',...Object.keys(topics)].map((id,i)=>({id,label:topicNames[i],count:id?topics[id].length:printedGroups.length}));
}
const topicByProject=new Map();
for(const [topic,names] of Object.entries(topics)){
 for(const name of names){
  if(!Object.hasOwn(projects,name)||topicByProject.has(name))throw Error('Invalid MOD topic');
  topicByProject.set(name,topic);
 }
}
if(topicByProject.size!==Object.keys(projects).length)throw Error('Unclassified MOD');
// Rendered previews keep the credit, original and license of the specified part.
const previews={
 reaper:"reaper_mgn9h_6mm",
 ab_bn:"ab_bn_5015_zodiac_bmo_front",
 voron_m4:"voron_m4_main_body",
 goshxtruder:"goshxtruder_body",
 mini_lgx:"mini_lgx_universal_cowling",
 dragon_v0:"dragon_v0_blower_duct_left",
 nova_ab:"nova_ab_nova_front",
 sb_rapido:"sb_rapido_hotend_mount_front",
 ab_bmo:"ab_bmo_zodiac_front",
 sb_crazy_dragon:"sb_crazy_dragon_front_duct",
 sb_crazy_mozzie:"sb_crazy_mozzie_front_duct",
 sb_zodiac:"sb_zodiac_zodiac_front",
 ab_turbo:"ab_turbo_one_piece_front",
 sb_lizard:"sb_lizard_red_lizard_front",
 sb_ender:"sb_ender_pc_front",
 pocketwatch_17:"pocketwatch_17_main_body",
 lgx_chain:"lgx_chain_lgx_lite_mount",
 sherpa_dd:"sherpa_dd_dragon_fan_shroud_left",
 jetpack_v0:"jetpack_v0_jetpack_main_body",
 miniab_strain:"miniab_strain_top",
 sb_cw1_pcb:"sb_cw1_pcb_clip_on_mount_r1",
 lgx_can:"lgx_can_huvud_fly_sht42_mount",
 fannypack:"fannypack_8015_fan_cover",
 tophat_filter:"tophat_filter_charcoal_chamber",
 ellis_fan:"ellis_fan_5015_blower_mount",
 v24_exhaust:"v24_exhaust_100_mm_hose_adapter_rc3",
 hepa_exhaust:"hepa_exhaust_chamber_mount",
 duct_120:"duct_120_bowden_panel_mount",
 sw_dual_fan:"sw_dual_fan_electronics_bay_fan_mount",
 refill_please:"refill_please_left_core",
 miniab_pinda:"miniab_pinda_v0_1_dragon_cowling_v3",
 runout_unklicky:"runout_unklicky_pc4_m6_base",
 sw_crtouch:"sw_crtouch_mgn12_carriage_right",
 btt_sensor:"btt_sensor_snap_mount_a",
 ab_precision:"ab_precision_left_lower_frame",
 ge5c:"ge5c_eglm_05_hall_effect",
 sw_tension:"sw_tension_tensioner_body",
 mantis_5015:"mantis_5015_7434c28d132e",
 loudowl:"loudowl_016b735aa625",
 lgx_dual_rail:"lgx_dual_rail_34fabeae7579",
 lgx_covers:"lgx_covers_abe9035ff60d",
 vu_sammynorway_lgx_stealthburner_connector_cover:"vu_sammynorway_lgx_stealthburner_connector_cover_da948f0557f7",
 vu_hhammarstrand_afterburner_connector_cover_42sth20_1004as:"vu_hhammarstrand_afterburner_connector_cover_42sth20_1004as_95584911ce65",
 vu_arkeet_magnet_fan_cover:"vu_arkeet_magnet_fan_cover_c3a7e8639e57",
 vu_jappaj_fansaver:"vu_jappaj_fansaver_2226cf03a438",
 boxturtle:"boxturtle_0abd8964b805",
 vu_nomsplease_v0_pocket_watch_rear_relocation:"vu_nomsplease_v0_pocket_watch_rear_relocation_62f85d9be442",
 vu_elcrni_trident_internal_spool_holder:"vu_elcrni_trident_internal_spool_holder_cb9f185daeb7",
 vu_loganfraser_horseshoespoolholder:"vu_loganfraser_horseshoespoolholder_ef51ae4a24a2",
 vu_al3ph_filament_runout:"vu_al3ph_filament_runout_25989b5806c4",
 vu_bobbleheed_filament_runout:"vu_bobbleheed_filament_runout_f30aea881bab",
 vu_bladescraper_designs_cornerpanel_spoolholder:"vu_bladescraper_designs_cornerpanel_spoolholder_5d8bc06a1ed7",
 vu_bladescraper_designs_horizontal_spool_holder:"vu_bladescraper_designs_horizontal_spool_holder_87f62f966c22",
 vu_bluebear_bowden_fence:"vu_bluebear_bowden_fence_99ec3f08860c",
 vu_galvanic_bowden_tube_guide:"vu_galvanic_bowden_tube_guide_97c690706268",
 vu_jasrags_sw_fee_slot_filament_passthrough:"vu_jasrags_sw_fee_slot_filament_passthrough_544e054a3878",
 vu_kiloqubit_v0_reverse_bowden_mount:"vu_kiloqubit_v0_reverse_bowden_mount_209b125dba73",
 vu_henrikssn_parametric_spool_holder:"vu_henrikssn_parametric_spool_holder_bb417497d7b3",
 tap_r8:"tap_r8_f9a64088ab9d",
 klicky_v2:"klicky_v2_fdac3c73e370",
 vu_polar_ted_v0_1_its_not_a_sexbolt_switch:"vu_polar_ted_v0_1_its_not_a_sexbolt_switch_2cea8c96e570",
 vu_hartk1213_voron2_4_y_endstop_relocation:"vu_hartk1213_voron2_4_y_endstop_relocation_28650428f1a1",
 vu_andre_mini_afterburner_adxl345_mount:"vu_andre_mini_afterburner_adxl345_mount_fe1180f3d6b1",
 vu_3dpandme_thermistor_holder_zero:"vu_3dpandme_thermistor_holder_zero_d4f2902f3ccb",
 vu_bladescraper_designs_microswitch_pod_with_conector:"vu_bladescraper_designs_microswitch_pod_with_conector_f99d95b500ed",
 vu_padok_chain_anchor_adxl345_mount:"vu_padok_chain_anchor_adxl345_mount_5925e8f35b0d",
 vu_teookie_ab_dial_indicator_mount:"vu_teookie_ab_dial_indicator_mount_3ba5e84dd603",
 vu_al3ph_pl05_mount:"vu_al3ph_pl05_mount_543da001ab42",
 vu_arkeet_dti_mount:"vu_arkeet_dti_mount_5ef2ef94dfc4",
 vu_ferdi360_2_4_bedfan_backplates:"vu_ferdi360_2_4_bedfan_backplates_e62e4b426b4b",
 vu_see1807_voron_v0_exhaust_and_led_mod:"vu_see1807_voron_v0_exhaust_and_led_mod_c0e64ff8f91f",
 vu_stvptrsn_side_fan_support_no_tape:"vu_stvptrsn_side_fan_support_no_tape_a6a382e98697",
 vu_khay_v2_200_4020_electronics_fan:"vu_khay_v2_200_4020_electronics_fan_a774856d5aa0",
 vu_obomaker3d_c17_ext_cartridge:"vu_obomaker3d_c17_ext_cartridge_c97cbe8e3c62",
 vu_falo_magnetic_grill_cover:"vu_falo_magnetic_grill_cover_8fc8945006ad",
 vu_42bios_exhaust_filter_housing_side:"vu_42bios_exhaust_filter_housing_side_3ea965db3b64",
 vu_zzp8202_double_gear_ratio_z:"vu_zzp8202_double_gear_ratio_z_fb81828cd30a",
 vu_nhchiu_v0_1_movable_pulley_z:"vu_nhchiu_v0_1_movable_pulley_z_144fdae8fdff",
 vu_ruiqimao_v0_2_mgn9c_x:"vu_ruiqimao_v0_2_mgn9c_x_1e14270ba3f2",
 vu_phalanx_other_v2_idlers:"vu_phalanx_other_v2_idlers_55c3088cff1f",
 vu_dr_info_v2_4_z_drive_motor_tensioner_mod:"vu_dr_info_v2_4_z_drive_motor_tensioner_mod_68083f9a62e8",
 vu_ellis_short_z_joints:"vu_ellis_short_z_joints_044d010bbb22",
 vu_spaghetti_bolognese_z_drive_motor_mount:"vu_spaghetti_bolognese_z_drive_motor_mount_853a5db6fd58",
 vu_arkeet_mgn12:"vu_arkeet_mgn12_5cb336432415",
 vu_buzzdalf_ytension:"vu_buzzdalf_ytension_301428118d21",
 vu_yenda_vsw_more_robust_belt_paths:"vu_yenda_vsw_more_robust_belt_paths_df6c0353cd98",
 vu_tallman5_z_locks:"vu_tallman5_z_locks_c9ae0d198194",
 vu_itzo1978_pei_stop:"vu_itzo1978_pei_stop_05910e2cf3d5",
 vu_majarspeed_hartk_mount_galileo:"vu_majarspeed_hartk_mount_galileo_2ccec26eb077",
 vu_falo_toolhead_pcb_to_can:"vu_falo_toolhead_pcb_to_can_dbef03070967",
 vu_samwiseg0_ab_plug_microfit_1x4:"vu_samwiseg0_ab_plug_microfit_1x4_8b89b4aaa1b5",
 vu_mapleleafmakers_umbilical_collar:"vu_mapleleafmakers_umbilical_collar_a91b105cd5ff",
 vu_minsekt_rear_umbilical:"vu_minsekt_rear_umbilical_4c627aebc781",
 vu_dr_info_lever_connector_mount_side_fan_support:"vu_dr_info_lever_connector_mount_side_fan_support_53d26db2c082",
 vu_iakabos_v0_beltchain:"vu_iakabos_v0_beltchain_6ef766d18011",
 vu_alexandert_moss_270_clamping_hinges:"vu_alexandert_moss_270_clamping_hinges_8a6e323bfc06",
 vu_msiemons_tophathingev0_1:"vu_msiemons_tophathingev0_1_4390698cbd50",
 vu_printopal_magnetic_top_panel:"vu_printopal_magnetic_top_panel_23d43112de9f",
 vu_sjack1209_fridge_door_light_switch:"vu_sjack1209_fridge_door_light_switch_0e43ba6250fd",
 vu_zzp8202_pull_out_electrical_store:"vu_zzp8202_pull_out_electrical_store_7f764dceaad6",
 vu_baccula_revo_skirt_nozzle_holder:"vu_baccula_revo_skirt_nozzle_holder_3b73784dcd4a",
 vu_andre_v0_neopixel_front_bed_mount:"vu_andre_v0_neopixel_front_bed_mount_eb13aee4afb5",
 vu_kenadydwag44_sw_lightbar:"vu_kenadydwag44_sw_lightbar_718133260032",
 vu_koios_v0_c920_tophat_mount:"vu_koios_v0_c920_tophat_mount_b1a80d14317d",
 vu_mapleleafmakers_matchstick_diffusers:"vu_mapleleafmakers_matchstick_diffusers_3971d3dc5a20",
 vu_reemuson_sw_cyd_screen_case:"vu_reemuson_sw_cyd_screen_case_b7780358d468",
 vu_ademuri_lights_camera_voron:"vu_ademuri_lights_camera_voron_90ca13ee91d7",
 vu_chri_kai_in_angry_cam_usb:"vu_chri_kai_in_angry_cam_usb_c7f5a780ae3b",
 vu_hartk1213_voron0_2_2_8_wavesharedisplay:"vu_hartk1213_voron0_2_2_8_wavesharedisplay_cc5529ed4b33",
 vu_requ1em00_kirigami_led_bed_front:"vu_requ1em00_kirigami_led_bed_front_d311eea0ecee",
 lineux_hotswap:'lineux_hotswap_2771e29e6816a698',
 piro_air02:'piro_air02_557906299dc7729d',
};
export const printedGroups=Object.entries(projects).map(([name,[label]])=>({id:'mod-'+name,label:'MOD · '+label,title:label,topic:topicByProject.get(name),preview:previews[name]}));
// This revision has two bodies. Only the duct and fan plate are shared
// between their printed toolhead sets. The Monolith STEP covers the clips
// and body only. Keep the separate ProtoXtruder instructions with its parts.
function piroReferences(origin,path){
 const monolith=path.startsWith('STL/Monolith/'),extruder=path.startsWith('STL/ProtoXtruder/');
 const shared=path==='STL/Toolhead/Fan_Plate.stl',clip=path.startsWith('STL/Monolith/Clip_');
 const credit=extruder?'nhchiu · ProtoXtruder':clip?'WaschBaer · Xol Carriage for Monolith':null;
 const references=[];
 if(!monolith)references.push(['PIRO-AIR · PDF','Assembly/PIRO-AIR_Assembly_Guide.pdf']);
 if(extruder)references.unshift(['ProtoXtruder · PDF','Assembly/ProtoXtruder_Assembly_Guide.pdf']);
 if(monolith||shared)references.push(['Monolith · 9 mm','STL/Monolith/README.md']);
 references.push(['BOM · XLSX','Assembly/PIRO-AIR_BOM.xlsx']);
 const links=references.map(([label,file])=>({label,url:origin+file}));
 if(clip)links.push({label:'WaschBaer · Printables',url:'https://www.printables.com/model/1639728-xol-carriage-for-monolith-9mm-6mm-maybe-better-red'});
 if(extruder)links.push({label:'nhchiu · ProtoXtruder',url:'https://github.com/nhchiu/VoronMods/blob/761fee1df1b11ed952c167602fe5424485fde640/Extruders/ProtoXtruder/README.md'});
 if(!extruder){
  links.push({label:'Orion Hex Drive · Duct',url:origin+'STL/Toolhead/Duct.stl'});
  if(!monolith)links.push({label:'Xol · Belt clip',url:origin+'STL/Toolhead/Belt_Clip_x2.stl'});
 }
 return {
  ...(path.endsWith('/Main_Body.stl')||path.endsWith('/Main_Body_Monolith.stl')?{printTopDown:true}:{}),
  sourceLabels:true,
  source_cad_url:origin+(monolith?'STL/Monolith/Main_Body_Monolith_with_Clips.step':'CAD/PIRO-AIR02.step'),
  references:Object.freeze(links.map(link=>Object.freeze(link))),
  ...(clip?{license:'CC BY-SA 4.0',license_url:'https://creativecommons.org/licenses/by-sa/4.0/'}:{}),
  ...(credit?{manufacturer:'ONBOX_CREATIONS · '+credit}:{})
 };
}
const parts=new Map();
for(const [id,project,section,option,path,bytes,sha,dimensions,aliases=[]] of printedModSources){
 const [title,manufacturer,repo,commit,license,guide]=projects[project];
 if(!/^[a-z0-9_]+$/.test(id)||parts.has(id)||!path.toLowerCase().endsWith('.stl')||path.includes('..')||/[\\:?#]/.test(path)||
   !/^[a-f0-9]{64}$/.test(sha)||!/^[a-f0-9]{40}$/.test(commit)||!Number.isSafeInteger(bytes)||bytes<=84||bytes>20000000||(bytes-84)%50)throw Error('Invalid MOD source');
 const encode=p=>p.split('/').map(encodeURIComponent).join('/');
 const file=encode(path);
 if(aliases.some(p=>!p.startsWith('STLs/')||!p.endsWith('.stl')||p.includes('..')||/[\\:?#]/.test(p)))throw Error('Invalid MOD variant source');
 const origin='https://github.com/'+repo+'/blob/'+commit+'/';
 const cc=project==='goshxtruder';
 parts.set(id,Object.freeze({id,kind:'mod-'+project,module:'printed_'+id,section,option,label:title+' · '+option,
  ...(project==='lineux_hotswap'?{sectioned:true,source_variants:Object.freeze(aliases.map(p=>origin+encode(p)))}:{}),
  printed:true,manufacturer,representation:'STL',machine_installation_verified:false,
  source_version:title,source_commit:commit,source_url:origin+file,source_sha256:sha,
  guide_url:guide?origin+guide.split('/').map(encodeURIComponent).join('/'):null,
  source_extents_mm:Object.freeze([...dimensions]),bytes,
  raw:'https://raw.githubusercontent.com/'+repo+'/'+commit+'/'+file,
  license:cc?'CC BY 4.0':'GPL-3.0',license_url:cc?'https://creativecommons.org/licenses/by/4.0/':origin+license,
  ...(project==='piro_air02'?piroReferences(origin,path):{}),
  notes:'原本の部品資料。機体への取付と完成構成の適合は未検証。'}));
}

// A search result keeps the exact project and its matching source parts together.
const compact=s=>s.normalize('NFKC').toLowerCase().replace(/[\s._+\-/]+/g,'');
const indexed=printedGroups.map(group=>({
 group,
 rows:[...parts.values()].filter(p=>p.kind===group.id).map(item=>({
  item,keys:[item.raw,...(item.source_variants||[])].map(url=>{
   const path=decodeURIComponent(item.sectioned?url.split('/STLs/').at(-1):url.split('/').at(-1));
   return compact([item.sectioned?item.source_version:item.label,item.section,item.manufacturer,path].join(' '));
  })
 }))
}));
export function searchPrintedMods(query='',topic=''){
 const terms=query.trim().split(/\s+/).map(compact).filter(Boolean);
 // Match each Lineux file path independently, including identical files with
 // different names. HF must not match UHF, nor X the project name itself.
 const matches=(key,term)=>key.includes(term);
 const variantMatches=(key,term)=>['hf','uhf','x'].includes(term)?key.includes('rapido'+term):matches(key,term);
 return indexed.filter(({group})=>!topic||group.topic===topic).map(({group,rows})=>({
  group,items:rows.filter(({item,keys})=>keys.some(key=>terms.every(term=>item.sectioned?variantMatches(key,term):matches(key,term)))).map(r=>r.item)
 })).filter(result=>result.items.length);
}

export function withPrintedMods(catalog){
 const ids=new Set(catalog.items.map(item=>item.id)),modules=new Set(catalog.items.map(item=>item.module));
 for(const row of parts.values())if(ids.has(row.id)||modules.has(row.module)||Object.hasOwn(catalog.assets,row.module))throw Error('Duplicate MOD registration');
 return {...catalog,items:[...catalog.items,...parts.values()]};
}

function checkRow(row){
 if(!row||parts.get(row.id)!==row)throw Error('Unknown MOD identity');
}

export async function readPrintedMod(THREE,row,bytes){
 checkRow(row);
 if(!(bytes instanceof Uint8Array)||bytes.length!==row.bytes)throw Error('Incorrect STL length');
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
 if(hash!==row.source_sha256)throw Error('STL checksum mismatch');
 const source=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),count=source.getUint32(80,true);
 if(84+50*count!==bytes.length)throw Error('Invalid STL triangle count');
 // Keep the exact facet order, winding, supplied normals and attribute words.
 // No welding, repair or per-part alignment. Apply units and Z-up on the mesh.
 const p=new Float32Array(count*9),n=new Float32Array(count*9),tags=new Uint16Array(count);
 for(let i=0,offset=84;i<count;i++,offset+=50){
  const a=source.getFloat32(offset,true),b=source.getFloat32(offset+4,true),c=source.getFloat32(offset+8,true);
  if(!Number.isFinite(a+b+c))throw Error('Invalid facet normal');
  tags[i]=source.getUint16(offset+48,true);
  for(let v=0;v<3;v++){
   const k=i*9+3*v,d=offset+12+12*v;
   p[k]=source.getFloat32(d,true);p[k+1]=source.getFloat32(d+4,true);p[k+2]=source.getFloat32(d+8,true);
   if(!Number.isFinite(p[k]+p[k+1]+p[k+2]))throw Error('Invalid vertex');
   n[k]=a;n[k+1]=b;n[k+2]=c;
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.BufferAttribute(p,3));
 geometry.setAttribute('normal',new THREE.BufferAttribute(n,3));
 geometry.userData.facetAttributes=tags;
 geometry.computeBoundingBox();
 const size=geometry.boundingBox.getSize(new THREE.Vector3()).toArray();
 if(size.some((v,i)=>Math.abs(v-row.source_extents_mm[i])>0.000006)){geometry.dispose();throw Error('Unexpected MOD dimensions')}
 const material=new THREE.MeshStandardMaterial({color:0x536781,roughness:.52,metalness:.09,side:THREE.DoubleSide});
 const mesh=new THREE.Mesh(geometry,material);
 mesh.name=row.option;mesh.scale.setScalar(.001);mesh.rotation.x=-Math.PI/2;
 mesh.userData.part_key=row.id;mesh.userData.sourceSHA256=hash;
 const root=new THREE.Group();root.add(mesh);
 // PIRO bodies print on their top face. Present the fan opening below
 // the extruder seat as in the guide, keeping the STL and mesh intact.
 if(row.printTopDown)root.rotation.x=Math.PI;
 return root;
}

export async function loadPrintedMod(THREE,row){
 checkRow(row);
 const progress=beginModelLoading({model:row});
 try{
  const response=await fetch(row.raw,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
  if(response.status!==200||response.url!==row.raw)throw Error('STL request failed: '+response.status);
  const bytes=await readModelBytes(response,{spec:row,onProgress:event=>{
   if(event.loaded>row.bytes)throw Error('Incorrect STL length');
   progress.update('model',event);
  }});
  progress.assembling();
  return await readPrintedMod(THREE,row,bytes);
 }finally{progress.finish()}
}

export function releasePrintedMod(scene,cache,oldItem,newItem){
 if(!oldItem?.printed||oldItem.module===newItem.module)return;
 const {root}=cache.get(oldItem.module);
 scene.remove(root);cache.delete(oldItem.module);
 root.traverse(node=>{if(node.isMesh){node.geometry.dispose();node.material.dispose()}});
}
