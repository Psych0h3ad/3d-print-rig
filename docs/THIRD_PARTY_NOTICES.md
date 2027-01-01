# 出典と配布条件

## 3D Print Rig の利用条件

Psych0h3ad が権利を持つ独自のコード、文書、データには [3D Print Rig License 1.1](../LICENSE) を適用します。
2026年12月22日から、旧版の 3D Print Rig License 1.0 で公開したものにも 1.1 を選べます。

Claude、Claude Code、Claude API を含むすべての AI ツールを使えます。
Anthropic にも他社と同じ利用条件が適用されます。1.1 を選ぶと、旧版のこの2つの制限はどちらも解除されます。

過去の MIT 許諾、下記の第三者素材、[カスタム STEP](CUSTOM_STEP.md) に同梱する既存の再生成ツール3本の MIT 条件は変わりません。

## マシン一覧の静止CAD

Tridex v13、VORON Legacy、Salad Fork 1.1（180 mm）、Tri-Zero Alpha 6（120 mm）、
Doron-Velta R2 v20 のフレームは、各プロジェクトの公開 STEP から作成しました。
変換後のモデルとそのプレビューには GPLv3 を適用します。
[原作者、各版の CAD、ライセンス全文、変換方法と変更点](https://github.com/Psych0h3ad/3d-print-rig-community-models/tree/888cb4d03f4a5884a030d487c424febb495d0141/cad-references-v1)
を公開しています。これらのモデルに 3D Print Rig 独自の利用制限は適用しません。

## UI設計の参考資料

Layoutの余白、寸法フィールド、プリセットの選択表示と文脈に応じたパネル構成は、
Damir Sokolovsky（@heydamir）の[unslop](https://github.com/heydamir/unslop)
の設計指針を参考に、本アプリ用に調整しています。
参考資料のライセンスは[CC BY 4.0](https://github.com/heydamir/unslop/blob/main/LICENSE)です。
原資料の画像、動画、実行スクリプトは同梱していません。

操作への即応、不要なアニメーションの削減、長いラベルの検査には
Emil Kowalskiの[Skills for Designers and Engineers](https://github.com/emilkowalski/skills)
を参考にしています。Copyright (c) 2026 Emil Kowalski、
[MIT License](https://github.com/emilkowalski/skills/blob/main/LICENSE)。
本アプリの3Dモデルには、それぞれの出典の条件が引き続き適用されます。

各CAD・Modのライセンスは個別に適用されます。ビューアー全体や全モデルを一括でGPLまたはMITとして扱いません。
使用形状の取得版と、原設計を照合した参考commitを区別しています。SIBOOR取得CADの版はSHA256で識別します。

## StealthChangerの複数ドック表示

DraftShift/StealthChanger `50e3c769297b273ac390fb33b455aa7f4dfe3099`、DraftShift/ModularDock `597fad34f3a1233ed1c182ec221a8da9ba68ac33` の原本形状を使用（GPL-3.0）。上部2020へのM5後入れナットはVoronDesign/Voron-Trident `a8628f48546948ce1fc15511b7765b7f31f80722` の原本を回転・配置（GPL-3.0）。形状寸法は保持しています。各ヘッド・ホットエンド・押出機の条件はそれぞれの項目を参照。

Xol / Sherpa Mini / Rapido 2 UHFとJabberWocky / Conchの待機配置を登録。SBは原本ドックとの干渉により待機配置には含めません。底側クロスバーの締結部品は上部取付表示から除外。追加の補強・保持用ハードウェア・配線・ドア・全可動域・自動ドッキングは未検証です。[配置と検証範囲](CHANGER_BANK.md)に原本版と編集可能なソースの案内があります。

## SIBOOR Trident JUNE / ClickyClacky・FumePack

作者：Lzhikai
配布元・参考元：https://github.com/Lzhikai/SIBOOR-Voron-Trident-June/tree/2dccffff009af5eb511ff6a6bbbdd8a3e8ec5ef3
版：2dccffff009af5eb511ff6a6bbbdd8a3e8ec5ef3 / 300mm STEP SHA256: 0c8eeb356bd3809dee9c0909d182262b714048eaa98bad1da90d33c0d5b1f88e
適用範囲：取得した300mm STEPから350へ再構成した本体。ドア・フィルターを含む。
ライセンス：再配布条件の明記を確認できず / 公開前に確認が必要
変更：配置・表示用三角形化・配色の調整。機種ごとの変更履歴を検証記録に保存。
上記commitはキット資料の版。取得したSTEPはこのSHA256で識別し、同commitから取得したCADとは扱いません。

## SIBOOR V2.4 旧キット資料

作者：Lzhikai
配布元・参考元：https://github.com/Lzhikai/SIBOOR-Voron-2.4/tree/9aed87dc4e01b53cebb0604efc2ca1495be7bcf4
版：9aed87dc4e01b53cebb0604efc2ca1495be7bcf4
適用範囲：資料参照のみ。現在のV2.4表示モデルのCNC形状には使用していません。
ライセンス：再配布条件の明記を確認できず / 公開前に確認が必要
変更：資料参照のみ。形状の変更・追加なし。

## SIBOOR V2.4 AUG CNC キット資料

作者：Lzhikai
配布元・参考元：https://github.com/Lzhikai/SIBOOR-Voron-2.4-AUG/tree/e3569bf1dca2e5056a3d4612620255e81cec91f9
版：e3569bf1dca2e5056a3d4612620255e81cec91f9
適用範囲：キットの仕様・マニュアル参照のみ。CNC形状は未導入。
ライセンス：再配布条件の明記を確認できず / 公開前に確認が必要
変更：資料参照のみ。形状の変更・追加なし。

## VORON Trident R2

作者：VoronDesign
配布元・参考元：https://github.com/VoronDesign/Voron-Trident/tree/a8628f48546948ce1fc15511b7765b7f31f80722
版：a8628f48546948ce1fc15511b7765b7f31f80722
適用範囲：独立した標準Trident 350の筐体・フレーム・3Z・ベッド・パネル、および6 mm XYガントリー。SIBOORのR2交換ガントリーにも使用。
ライセンス：GPL-3.0
変更：配置・表示用三角形化・配色の調整。機種ごとの変更履歴を検証記録に保存。
原文：../site/licenses/voron_trident/LICENSE

## VORON V2.4 R2

作者：VoronDesign
配布元・参考元：https://github.com/VoronDesign/Voron-2/tree/a192410e27ea345644ae5c4b29b4c9c40cbe1a73
版：a192410e27ea345644ae5c4b29b4c9c40cbe1a73
適用範囲：250の公式アセンブリから構築したV2.4 350基準モデル。
ライセンス：GPL-3.0
変更：配置・表示用三角形化・配色の調整。機種ごとの変更履歴を検証記録に保存。
原文：../site/licenses/voron_v24/LICENSE

## Stealthburner / Clockwork 2 / Revo CAD

作者：VoronDesign
配布元・参考元：https://github.com/VoronDesign/Voron-Stealthburner/tree/8bcb9c246fac19d8ac03931ef97fa07c5e5f0f2b
版：8bcb9c246fac19d8ac03931ef97fa07c5e5f0f2b
適用範囲：SBの追加ホットエンド取付、CW2修復用形状。
ライセンス：GPL-3.0
変更：配置・表示用三角形化・配色の調整。機種ごとの変更履歴を検証記録に保存。
原文：../site/licenses/stealthburner/LICENSE

## Xol Toolhead / Sherpa Mini CAD

作者：Armchair-Heavy-Industries
配布元・参考元：https://github.com/Armchair-Heavy-Industries/Xol-Toolhead/tree/c00b13ef851d38fef6e295e18296650e1ca50d7e
版：c00b13ef851d38fef6e295e18296650e1ca50d7e
適用範囲：Xol本体、6/9 mmクランプ、Revo/Rapido取付、押出機マウント。
ライセンス：CC BY-NC-SA 4.0（部品別例外あり）
変更：配置・表示用三角形化・配色の調整。機種ごとの変更履歴を検証記録に保存。
G2SA / WWG2はGPL、Annex DFAは別ライセンス。現在の構成には含めていません。GPLとCCの適用範囲を部品単位で保持します。
原文：../site/licenses/xol/LICENSE

## Phaetus Rapido 2 HF / UHF

作者：Phaetus
配布元・参考元：https://github.com/Phaetus/Rapido-2/tree/d1f1a5d58db21d7ed0e690d34ddca5f89e339d8a
版：d1f1a5d58db21d7ed0e690d34ddca5f89e339d8a / HF原本 Product Models/Rapdio 2-hf.prt.stp / SHA256 ee13d671002ff07406c56738aa77278f8f56b55d737faf7e14ff7f6b16cb21c7。UHF取得版はSIBOOR・Xolの記録を参照。
適用範囲：HFはメーカー原本。UHFはSIBOOR／Xolアセンブリに含まれる形状を使用。
ライセンス：再配布条件の明記を確認できず / 公開前に確認が必要
変更：配置・表示用三角形化・配色の調整。機種ごとの変更履歴を検証記録に保存。

## Disco on a Stick XXL

作者：bartlammers / BLAMM!（VoronDesign/Voron-Hardware）
配布元・参考元：https://github.com/VoronDesign/Voron-Hardware/tree/5e5fca5761380576a8bb77f7301cdee90afa0e6e
版：5e5fca5761380576a8bb77f7301cdee90afa0e6e
適用範囲：基板・2020ブラケット。左右に2本、50灯。
ライセンス：GPL-3.0
変更：配置・表示用三角形化・配色の調整。機種ごとの変更履歴を検証記録に保存。
原文：../site/licenses/disco/LICENSE.md

## Trident CNCガントリーの原設計

作者：ShenLin / GKD Team（AWD原案：aTinyShellScript・DoubleT）
配布元・参考元：https://github.com/GKD-Team/Voron-Trident-CNC-Gantry/tree/a073f12e6d1b1115846662cb0c45ac46cb8aae3a
版：a073f12e6d1b1115846662cb0c45ac46cb8aae3a
適用範囲：原設計・採用予定品の資料照合。現在のビューアーへCADを追加していません。
ライセンス：GPL-3.0
変更：変更・再配布なし。
SIBOOR公式資料がリンクするShenLinの設計。現行SIBOOR各部品との同一性は未確認。
原文：../site/licenses/gkd/LICENSE

## Chaoticlab CNC Kit V2.0

作者：Chaoticlab
配布元・参考元：https://github.com/Chaoticlab/Voron-2.4-CNC-Parts-Kit-V2.0/tree/e1d1451b613b7dfc9033e9597e41d097c80ae578
版：e1d1451b613b7dfc9033e9597e41d097c80ae578
適用範囲：原設計・採用予定品の資料照合。現在のビューアーへCADを追加していません。
ライセンス：CC BY-NC-ND 4.0
変更：変更・再配布なし。
公開リポジトリはマニュアルのみ。組込み用の全CNC CADと、改変した組合せを公開する許諾が必要。
原文：../site/licenses/chaotic_v2/LICENSE.md

## Orbiter V2.0

作者：dr. Lorincz Robert / LDO Motors
配布元・参考元：https://www.orbiterprojects.com/orbiter-v2-0/
版：V2.0 mockup ZIP / SHA256 a8b041652022fa350f7ddc4fb0f7962f7df02eabeb3c00df435a30b07de59818
適用範囲：Xol Orbiter2の押出機・内部機構。
ライセンス：CC Attribution–NonCommercial–ShareAlike（取得ファイルに版番号の明記なし）
変更：配置・表示用三角形化・配色を変更。
原文：../site/licenses/orbiter2/LICENSE.txt

## Three.js

作者：Three.js contributors
配布元・参考元：https://github.com/mrdoob/three.js/tree/r180
版：0.180.0
適用範囲：3D描画・GLTF読み込み・カメラ操作。
ライセンス：MIT
変更：公式モジュールを同梱。
原文：./vendor/THREE_LICENSE.txt

## Clicky-Clack Fridge Door

作者：tanaes / whoppingpochard
配布元・参考元：https://github.com/tanaes/whopping_Voron_mods/tree/62268ed817878e54d6a1186882060aa8368d4f0f/clickyclacky_door
版：62268ed817878e54d6a1186882060aa8368d4f0f / 原設計を照合した参考commit。使用形状はSIBOOR配布版／300mm STEP SHA256で識別。
適用範囲：SIBOOR本体に含まれるドア・フィルターの原作者クレジット。参考commitからCADを追加取得していません。
ライセンス：原設計 GPL-3.0。SIBOOR版の変更範囲・対応版は未確定。
変更：350への配置・寸法調整・表示用三角形化・配色。
SIBOORのキットマニュアルが原設計を参照。使用したSTLの版・SHA256はSOURCE_DOWNLOADS.json、本体CADはSOURCE_PROVENANCE.jsonに記録。原設計のGPLを他のSIBOOR独自部品の許可とは扱いません。
原文：../site/licenses/clickyclacky/LICENSE

## FumePack

作者：Exerqtor（原案・前身：smooshworx、DoubleT、oab1、Nevermore）
配布元・参考元：https://github.com/Exerqtor/Voron/tree/6831a71b915dd4eebb9db524d54a9e1a82e21289/Mods/fume_pack
版：6831a71b915dd4eebb9db524d54a9e1a82e21289 / 原設計を照合した参考commit。使用形状はSIBOOR配布版／300mm STEP SHA256で識別。
適用範囲：SIBOOR本体に含まれるドア・フィルターの原作者クレジット。参考commitからCADを追加取得していません。
ライセンス：原設計 GPL-3.0。SIBOOR版の変更範囲・対応版は未確定。
変更：350への配置・寸法調整・表示用三角形化・配色。
SIBOORのキットマニュアルが原設計を参照。使用したSTLの版・SHA256はSOURCE_DOWNLOADS.json、本体CADはSOURCE_PROVENANCE.jsonに記録。原設計のGPLを他のSIBOOR独自部品の許可とは扱いません。
原文：../site/licenses/fumepack/LICENSE

## Sherpa Mini / Annex Engineering

作者：Anlin / Annex Engineering
配布元・参考元：https://github.com/Annex-Engineering/Sherpa_Mini-Extruder/tree/e95e98dcb83f523c33f022acfd5be4893082ae3c
版：e95e98dcb83f523c33f022acfd5be4893082ae3c / Xol内蔵r16と、同commitのCAD/sherpa_mini_release_2_rev1.STEP（Release 2 Rev1 / a3 r17）。取得SHA256: 4191b448e17622d4d29d95c8d5237f4a4f4c74aef5d128862d2f7b83e5192ea2。
適用範囲：Xol内蔵r16と、Annex原本のSherpa Mini Release 2 Rev1。Short/Long idler・K frontを分離して配置。
ライセンス：ANNEX ENGINEERING HARDWARE AND SOFTWARE EULA（別条件）
変更：Xol由来の形状を配置・表示用三角形化・配色。
原設計は独自の非商用ライセンスを参照します。XolのCCと一括扱いせず、組込み版の適用条件・再配布条件を公開前に照合します。参照したライセンス版: 3d70dee4f4bbef3ab149159d68260d5b848d1152
原文：../site/licenses/annex_license/LICENSE.md

## 未解決事項

- 現在のTrident本体・300/350 STEP・GLB：SIBOOR配布物の再配布条件を確認できていません。GKD・ClickyClacky・FumePackの原設計ライセンスを、他のSIBOOR独自部品の許可へ拡張しません。

- Rapido 2 HF/UHFの形状：メーカーの配布リポジトリでライセンスを確認できていません。公開配布条件を確認する必要があります。

- SIBOOR V2.4 AUG CNC 300/350：SIBOOR AUGとChaoticlab CNC Kit V2.0の確認済みツリーに全体STEP/F3Dはありません。V1のSBキャリッジ1個だけではV2キットを構築できません。全CNC部品、キット版、プローブ・ホットエンド構成を識別できる原本が必要です。

- 今後のAUG CNC取付・組合せ公開：参照したChaoticlab V2.0のLICENSE.mdはCC BY-NC-ND 4.0です。改変した組合せの公開条件を確認する必要があります。現在の表示モデルにはCNC Kit V2の形状を取り込んでいません。

- VORON Trident R2 / V2.4 R2の300/350標準STEP：公式全体CADは250基準です。Trident 350の表示モデルは独立した筐体・3Z・ベッドと交換式ヘッドを組み合わせていますが、完成標準STEPのダウンロードには登録していません。300/350の完成標準STEPの再読込検証は未完了です。V2.4 350基準モデルは可動配線などを除外しているため、完成標準STEPとして代用しません。

- Xol / Orbiter 2.0：取得LICENSE.txtはAttribution–NonCommercial–ShareAlikeを記載しますが、版番号が明記されていません。根拠なしにCCの版番号を決めません。

- Xol内蔵のSherpa Mini：原設計はANNEX ENGINEERING HARDWARE AND SOFTWARE EULAを参照します。XolのCCで一括再許諾しません。Xol Assembly Guide 20240615内蔵版の適用条件と、原作者のパーツを含めたビューアー配信条件が未照合です。

## Phaetus Dragon SF / ST

作者：Phaetus
配布元・参考元：https://github.com/Phaetus/Dragon-ST/tree/00bcd5c833634a5bf1db4af16baadc1ee57d254e
版：00bcd5c833634a5bf1db4af16baadc1ee57d254e / 取得STEP SHA256: c04c6e0b9840307214a64afa795ca76d4a479e9dba802c01ed21273f7f2e6ef2
適用範囲：SB / Xolに対応するメーカー形状。
ライセンス：README: personal use only / commercial use prohibited
変更：V6変換アダプターを除外し、専用4本ボルトのマウントに配置。表示用三角形化・部位別配色。
原文：../site/licenses/dragon_st/README.md

## Phaetus Dragon HF

作者：Phaetus
配布元・参考元：https://github.com/Phaetus/Dragon-HF/tree/b2a8a226539c826e9543f87b136d7d26afa7cccf
版：b2a8a226539c826e9543f87b136d7d26afa7cccf / 取得STEP SHA256: 8e23c8a9f3c6f1d9d28d3691e87bbad11917efbcc957043b956ebd7817ef9a5a
適用範囲：SB / Xolに対応するメーカー形状。
ライセンス：README: personal use only / commercial use prohibited
変更：V6変換アダプターを除外し、専用4本ボルトのマウントに配置。表示用三角形化・部位別配色。
原文：../site/licenses/dragon_hf/README.md

## VORON Afterburner / E3D V6 CAD

作者：VoronDesign / E3D
配布元・参考元：https://github.com/VoronDesign/Voron-Afterburner/tree/9ebb6bc38ac3a73d513c1d4beb0f88e9061c9073
版：9ebb6bc38ac3a73d513c1d4beb0f88e9061c9073 / Afterburner_Assembly.step SHA256: 00613b8e448d663dee0673cfb1a9c2b826e33fc4e6dfdb56ba88d2e28e664eb5
適用範囲：公式アセンブリ内の1.75 mm V6本体、ノズル、ヒーター、ヒートブレーク。SB用マウントと組合せ。
ライセンス：GPL-3.0
変更：V6構成部品を抽出し、SBの取付規格に配置。表示用三角形化・配色。
原文：../site/licenses/afterburner/LICENSE

## Trident Bed Fans

作者：CannedBass（原案: Andrew Ellis）
配布元：https://github.com/VoronDesign/VoronUsers/tree/8e5067f4f6457da8a552983dd210ec48c40be2ca/printer_mods/CannedBass/Trident_Bed_Fans
版：8e5067f4f6457da8a552983dd210ec48c40be2ca / 5015_Bed_Fan_Mount_Trident.step SHA256: 6b9c20ce3fddab6870f77e9c6dbf0d2e5a0cf7391931c0537e8d0299966c1717
適用範囲：SIBOOR / VORON Trident 350のベッド支持フレームに5015ブロワー2基を追加。
ライセンス：GPL-3.0
変更：作者の装着写真に合わせて吸入口を下へ向け、機種ごとの取付面に配置。M3 Tナットを追加し、ベッドのZ移動へ登録。装着時のZ表示範囲は0〜230 mm。
原文：../site/licenses/trident_bedfans/LICENSE.md

## 部品単体の参考CAD

ライブラリの各モデルに原本URL・commit（ある場合）・取得ファイル名・SHA256・配布条件を記載します。プリンターへの組付けが未確認の部品も単体で表示します。

- Trianglelab: Dragon ACE HF / Volcano、Rapido ACE HF / UHF-MZE。メーカー配布の本体参考CAD。
- Phaetus: Dragonfly BMS 6/7フィン。取得commit 791f6e2131595211c33c55ab37f44f84d7247c46。READMEはpersonal use only / commercial use prohibited。
- E3D製品参考CAD: Revo Voron、Revo Voron PZ・コントローラー。Revo MicroはPrintables model 717580の配布参考CAD（CC BY-NC-ND 4.0）。
- Slice Engineering: Copperhead screw / groove mount。配布元と取得版を各モデルに記載。
- Bondtech: LGX Lite Simplified V6。本体参考CAD。
- Annex Engineering: Sherpa Mini Release 2 Rev1。独自EULAを個別に保持し、K frontとShort/Long idlerを選択。

単体ライブラリの変換は、ソリッドの寸法・体積を保持した表示用変換です。専用マウントのない部品を組付け済みとして表示しません。

## Galileo 2 / G2E 単体

作者：JaredC01。取得commit 98f8a37944d7277cd37231776400553cc402219f。配布元 https://github.com/JaredC01/Galileo2 。GPL-3.0（原文：../site/licenses/galileo2/LICENSE）。標準PTFE入口・3穴チェーンアンカーを選択し、CAN基板は省略。SB/R2の比較用構成と専用マウントを使うXol/G2SA構成も登録。干渉が残る組み合わせは構成ごとに交差体積を表示。CNCへのG2E取付は未登録。

## 機種別の固定フレームMod

Disco XXLはSIBOOR / VORON Trident 350ではZ480 mm、VORON V2.4 350ではZ510 mmの上部2020フレーム下面に配置。V2.4のZガントリーとは別の固定フレームへ登録し、LEDと光源を同じ配置に保ちます。

Sturdy Handlesの作者はjeoje。配布元 https://github.com/VoronDesign/VoronUsers/tree/8e5067f4f6457da8a552983dd210ec48c40be2ca/printer_mods/jeoje/Sturdy_Handles 。取得commit 8e5067f4f6457da8a552983dd210ec48c40be2ca / 原本SHA256 a1b006652e8a1005e7b4871fc089cb373136cacf3cd197d80b76f946c644caec 。GPL-3.0（原文: ../site/licenses/sturdy_handles/LICENSE.md）。M5原設計の本体2個を表示し、参考押出材と印刷台上の複製を除外。標準2020プロファイルとの接触リップを約2.6133 mm³／個だけ逃がすフィット調整を実施。取付軸と外寸を保ち、締結部品は省略。作者BOMは各ハンドルにM5x12 SHCSとM5 Tナットを各2個。強度・耐荷重は計算していません。


## 選択できるベッドプローブ

### Beacon RevD / RevH

作者：Beacon。配布元：https://github.com/beacon3d/docs/tree/bb8e34c6fd7fb3b200c3a2688fee9f4ce8c76278/mcad/beacon。取得commit：bb8e34c6fd7fb3b200c3a2688fee9f4ce8c76278。

版：RevD SHA256 186f190756af36c45ed8ed55347c8a6bef18a8a1b7b5569e1fef73486c025bd7 / RevH SHA256 248898016e4b03f387b32c5cb73e6c124ae0039d84a4b0b5fe651eea07460470。

適用範囲：メーカーのNormal基板参考CAD。XolとSB用マウントへ剛体配置。干渉確認用の領域は実物部品として表示しません。

配布条件：MIT（Molex sub-assemblyには原文中の別条件が適用）

変更：表示用変換・剛体配置・配色。実体ソリッドの寸法と体積を保持。

### Cartographer V1–V3 / V4

作者：Cartographer3D。配布元：https://github.com/Cartographer3D/cartographer-probe/tree/bf01749f16f239b5310aaf03e96b18e9dfb9b832/STEP/Cartographer%20Probes。取得commit：bf01749f16f239b5310aaf03e96b18e9dfb9b832。

版：V1–V3 SHA256 05ae752f2e0deb8f8927d9dec9d6432fd127d24d89f03a425d90fea450b2498f / V4 SHA256 7496da4afc02fd3bfe8eec6fcdee32f5b6c41682f26b159305d24595222e6111。

適用範囲：Standard基板のメーカー参考CAD。Xol・SBの構成比較に使用。

配布条件：取得したSTEPの再配布ライセンス表記なし。VORONやビューアーのGPLをこの基板へ適用しません。

変更：表示用変換・剛体配置・配色。基板の実体ソリッドを保持。シルク表面と参考領域を実物の部品数へ加えません。

### Stealthburner Beacon carriage

作者：Trails / ANNEX Engineering Team。配布元：https://github.com/Annex-Engineering/Annex-Engineering_User_Mods/tree/c73acdda56535898fb3aef6b62998388e0c51670/Printers/Non_Annex_Printers/VORON_Printers/VORON_V2dot4/annex_dev-stealthburner_beacon_x_carriage。取得commit：c73acdda56535898fb3aef6b62998388e0c51670。

版：beacon_sb_xcarriage.STEP SHA256 ed6ea6778deb604c0c23eeeffc5f07b482e0f0b80c4c813c59a2309a56a58a9f。

適用範囲：MGN12H用のSB左右キャリッジ。CW2 / Revo / R2とV2.4の比較用。

配布条件：GPL-3.0

変更：原寸の左右キャリッジを登録し、2.8 mm絶縁スペーサーとM3×10ボタン頭ねじを追加。メーカーの金属除外領域と交差する組み合わせは注意を表示。

XolマウントはArmchair Heavy Industriesの同じc00b13ef851d38fef6e295e18296650e1ca50d7e版。基板の外形・部品寸法は保持し、印刷マウントだけの小さな接触を0.15 mmの局所的な逃げで修正した構成を含みます。元データのフィレット端で自己交差する輪郭には0.05 mm厚の局所的な逃げを加え、STEPの読み戻しでも有効なソリッドになるよう修正。変更量は各モジュールのbracket_removed_volume_mm3とstep_repair_reliefsへ記録。UHFと通常ホットエンドでブラケットを交換し、Revo構成では0.3 mmの絶縁スペーサーを使用。V4 UHFでは0.1 mmの絶縁スペーサーを使用。

R2のSB下側ベルト固定ねじ・インサートを公式キャリッジの穴軸へ2.000294 mm移動。SB/Revoの一部プローブではこの固定ねじと金属除外領域が交差するため、構成選択に「金属干渉あり」を表示。基板本体が接触しないことと、センサーの実機動作の適合は別に判定します。

Xol / Dragon SF–HFではBeacon RevD、Cartographer V1–V3・V4の金属除外領域とヒートシンクが交差します。これらは部品本体の配置を比較するための構成で、金属干渉を注意表示し実機の適合を保証しません。

R2印刷キャリッジの内側面に0.002 mm幅の局所的な逃げを追加し、STEP保存・読み戻し後の輪郭エラーを修正。UHFで元CADのベッド面がノズルを越える構成は、表示上の基準ベッド位置を下げて0.2 mmの間隔を確保。ベッド・ガイドブロック・付属部品へ同じ移動量を適用します。実機のZオフセット設定は含みません。


### Monolith Gantry R1

作者：Monolith3D。配布元：https://github.com/Monolith3D/Monolith_Gantry/tree/5b729c2f96bdbd24ea180a80476364727444c038。使用commit：5b729c2f96bdbd24ea180a80476364727444c038。

適用範囲：250/350 mmガントリー単体。Trident/V2.4、Printed/Sheet metal、2WD/AWD、6/9 mmの32構成。

配布条件：CC BY-NC-SA 4.0。原文：[LICENSE](../site/licenses/monolith_gantry/LICENSE)。

変更：コーナーを剛体移動。梁・ベルトの直線部を延長し、レール穴周期を繰返し。微小な不正スペーサー面を実測プロファイルで修復。Hybrid Zの円錐面は形状を保持した有理NURBS表現へ変換し、STEP読み戻しの形状エラーを修復。

ガントリーの設計データはCC BY-NC-SA 4.0。別リポジトリのクランプはGPL-3.0。ビューアーコードのGPLを全モデルへ一括適用しません。


### Monolith Belt Clamps

作者：Monolith3D。配布元：https://github.com/Monolith3D/Toolheads_for_Monolith/tree/e205bff37e405bfbeb40fe2d8f46dbeda45c7b73。使用commit：e205bff37e405bfbeb40fe2d8f46dbeda45c7b73。

適用範囲：Milled・SLMクランプの部品単体CAD。ガントリーとは別のライセンス。

配布条件：GPL-3.0。原文：[LICENSE](../site/licenses/monolith_toolheads/LICENSE)。

変更：原寸の表示用変換・配色。ヘッドへの取付は未登録。


### MetalTap

作者：Vitalii3D-xyz。配布元：https://github.com/Vitalii3D-xyz/MetalTap/tree/62603ad970bc9fd836c8d8f24eed7e084a324a43。使用commit：62603ad970bc9fd836c8d8f24eed7e084a324a43。

適用範囲：配線式光学センサーとOptoTap式の原本組立を別表示。

配布条件：GPL-3.0。原文：[LICENSE](../site/licenses/vitalii_metal_tap/LICENSE)。

変更：重複していたセンサー・アダプターの選択肢を分離。原寸の表示用変換・配色。機体への取付・TAP動作は未検証。


### Vitalii Lightweight X Carriage

作者：Vitalii3D-xyz。配布元：https://github.com/Vitalii3D-xyz/VoronLightweightXCarriage/tree/8dce8deed9f481724058dfef3fe2beecdd8897e1。使用commit：8dce8deed9f481724058dfef3fe2beecdd8897e1。

適用範囲：SB・Xol用キャリッジ原本。SBは6ホットエンドの比較用試着を登録。

配布条件：GPL-3.0。原文：[LICENSE](../site/licenses/vitalii_lightweight/LICENSE)。

変更：MGN12/SB穴軸で剛体配置。SIBOOR由来CW2カバー等とのCAD干渉を表示。プローブ用スペーサーと機体全域は未検証。


### DoubleT / Vitalii V2.4 Aluminum Gantry

作者：DoubleT / thiagolocatelli / 3DPrintingMods（原設計）、Vitalii3D-xyz（V2.4版）。配布元：https://github.com/Vitalii3D-xyz/DoubleT-2.4AluminumG/tree/8c4ed183c02db7814ed02d234e20bfdea77dd892。使用commit：8c4ed183c02db7814ed02d234e20bfdea77dd892。

適用範囲：AB・XY・フロントアイドラーの原本組立。梁・モーター・ベルトを含まない。350 mm機への置換は未登録。

配布条件：GPL-3.0。原文：[LICENSE](../site/licenses/vitalii_doublet/LICENSE)。

変更：原寸の表示用変換・配色。

READMEが原設計のhttps://github.com/3DPrintingMods/VoronTrident-AluminumG を案内しています。使用形状は上記Vitalii版commit。


Monolithのベルトは原本の切断端・経路外形を保持し、2 mm周期の独立した可視化用歯列を作成。STEPでは半歯ごとの曲線面として表現。製造用のGT2歯形仕様・切断長・弾性伸びは再現しません。通常TridentとSIBOORの延長区間は、それぞれの原本の歯付き区間を繰り返して構成。

### StealthChanger V1.1 / BT123 Split Keeper

作者：DraftShift。配布元：https://github.com/DraftShift/StealthChanger/tree/50e3c769297b273ac390fb33b455aa7f4dfe3099。使用commit：50e3c769297b273ac390fb33b455aa7f4dfe3099。

適用範囲：MGN12接続部、9種の専用バックプレート、6/9 mmと反転経路の4仕様。BT123の9 mm・Monolith専用Keeperを使用。

配布条件：GPL-3.0。原文：[LICENSE](../site/licenses/stealthchanger/LICENSE)。

変更：原本の選択肢・構築用ボディ・印刷サポートを分離。表示用変換・配色。修復箇所は各モジュールのnative_repair/native_repairsへ記録。

### ModularDock

作者：DraftShift。配布元：https://github.com/DraftShift/ModularDock/tree/597fad34f3a1233ed1c182ec221a8da9ba68ac33。使用commit：597fad34f3a1233ed1c182ec221a8da9ba68ac33。

適用範囲：8種のドックを原本の別組立として表示。バックプレートへのドッキング・機体取付は未登録。

Xolのベースは同commitのSTLs/XOL/Base.stlを使用し、元の2020ドック前面・ベース外形へ剛体配置。原寸STLから生成したソリッドを使用し、ベースと周囲の印刷部品の交差を確認。元ファイルのハッシュ・姿勢はモジュールのsource_recordsとxol_base_registrationへ記録。

配布条件：GPL-3.0。原文：[LICENSE](../site/licenses/modular_dock/LICENSE)。

変更：原本の選択肢・構築用ボディ・印刷サポートを分離。表示用変換・配色。修復箇所は各モジュールのnative_repair/native_repairsへ記録。

### TapChanger

作者：viesturz。配布元：https://github.com/viesturz/tapchanger/tree/a7b19f99a2ef520485082251917403a5bfd542cd。使用commit：a7b19f99a2ef520485082251917403a5bfd542cd。

適用範囲：Rods / Plates / Liftbar、SB・MiniSB・Dragon Burner・Xolを原本の別構成として表示。Xolは実験版。

配布条件：GPL-3.0。原文：[LICENSE](../site/licenses/tapchanger/LICENSE)。

変更：原本の選択肢・構築用ボディ・印刷サポートを分離。表示用変換・配色。修復箇所は各モジュールのnative_repair/native_repairsへ記録。

StealthChangerのBT123 Split Keeperは同リポジトリ内のUserMods/BT123を使用。STLの原寸の輪郭・空洞を保持してCAD化。V1.1シャトルの不正なM3穴へ0.00001 mmの半径余裕を追加。TapChangerの不正なtrimには最大0.005 mmのネイティブ許容値を復元。Dragon Burnerのtrimは原本STEPから再生成し、全1405頂点を0.00001 mm以内で保持。体積差は0.509 mm³（約0.0019%）。各設計の版・元ファイル・ハッシュ・変更量は配布メタデータに記録。

A4T・Xolの原本バックプレートでは下側参考ピンだけが印刷部品の穴軸からY方向へ0.1 mmずれていたため、ピンを原寸のまま-0.1 mm剛体移動。3本のピンとブッシュの軸を照合して組立全体の姿勢を登録。印刷部品の形状とピン寸法は変更しません。

TapChanger SB/Rodsの参考ホットエンドとCW2本体は、STEPの読み戻しで無効になるtrimを有理NURBS表現と再生成したパラメーター曲線で修復。全1026頂点を0.00001 mm以内で保持し、外形差は0.000001 mm未満。体積の評価差はそれぞれ+0.1145 mm³・-0.2070 mm³（最大約0.003%）。再出力したSTEPを再度読み込み、有効なソリッドとして確認。

### JabberWocky Rev82 / completed toolheads

作者：kinematicdigit。配布元：https://github.com/kinematicdigit/Jabberwocky/tree/6a80220dccd343f6071043eac15a0db634559ebe。使用commit：6a80220dccd343f6071043eac15a0db634559ebe。

配布条件：CC-BY-SA-4.0。原文：[LICENSE.md](../site/licenses/jabberwocky/LICENSE.md)。完成ヘッド、専用Compound driveとConchは原寸のまま使用。外部配線参照、印刷サポート、代替プローブを省略。StealthChangerでは光学センサーと干渉する標準NH36ブラケットと基板を省略し、機械部だけを表示。

Galileo 2 G2SAの内部部品はJaredC01/Galileo2、commit 98f8a37944d7277cd37231776400553cc402219f、GPL-3.0。Xol用前面部品とG2SA/LGX Lite専用マウントはArmchair-Heavy-Industries/Xol-Toolhead、commit c00b13ef851d38fef6e295e18296650e1ca50d7e、CC-BY-NC-SA-4.0。各部品の配布条件は個別に適用。LGX Lite本体はライブラリのメーカー参考CADを使用。専用マウントの後側固定穴へ位置合わせ。LGX用PTFEは出口面より手前で切断。

SB用CW2、Galileo 2、Xol各押出機は取付軸を合わせた原寸の部品として表示。重なりは隠したり縮小せず、ネイティブ形状の交差体積を構成情報へ記録。微小な交差も適合済みとは扱わない。StealthChangerのプローブ変位はバックプレートとヘッドを一緒に移動する表示。自動ドッキングとプリンター全可動域は含まない。

TapChanger SB/Rods、Mini SB/Rods、Mini SB/Platesはviesturz/tapchangerの原本完成組立を使用。別置きのシャトル・ドックは元位置を保持し、異なる改訂間の接続適合を保証しない。

STEPで再出力時に不安定になる面の表現は、元の頂点と外形を照合したうえで修復。使用版・形状ハッシュ・修復記録は配布メタデータへ収録。

## V0 assemblies and component references

- [VoronDesign/Voron-0](https://github.com/VoronDesign/Voron-0/tree/a53fc87562fd630c846af38d7de850c894dc3d85) — `a53fc87562fd630c846af38d7de850c894dc3d85` (Voron0.2r1); GPL-3.0. License/README: `site/licenses/v0_voron_v02r1/`.
- [VoronDesign/Voron-0](https://github.com/VoronDesign/Voron-0/tree/a4d02db92a7dd71e8f2c72d6f74f6bc3b9d020c8) — `a4d02db92a7dd71e8f2c72d6f74f6bc3b9d020c8` (Voron0.2); GPL-3.0. License/README: `site/licenses/v0_voron_v02/`.
- [chirpy2605/voron](https://github.com/chirpy2605/voron/tree/cc2e749d09d7f24418f9f8c73c90bcefb1e29584) — `cc2e749d09d7f24418f9f8c73c90bcefb1e29584` (main); GPL-3.0. License/README: `site/licenses/v0_dragon_burner/`.
- [christophmuellerorg/voron_0_kirigami_bed](https://github.com/christophmuellerorg/voron_0_kirigami_bed/tree/70f0d9dc6186b6221332fb10eb46427437c7602d) — `70f0d9dc6186b6221332fb10eb46427437c7602d` (master); CC-BY-SA-4.0 or GPL-3.0 (sheet metal); GPL-3.0 (derived plastic). License/README: `site/licenses/v0_kirigami/`.
- [zruncho3d/ZeroClick](https://github.com/zruncho3d/ZeroClick/tree/15a5d084ef9ea179b5a695fca5706c417b2433d6) — `15a5d084ef9ea179b5a695fca5706c417b2433d6` (main); GPL-3.0. License/README: `site/licenses/v0_zeroclick/`.
- [MapleLeafMakers/V0_Stealth_Handles](https://github.com/MapleLeafMakers/V0_Stealth_Handles/tree/55107e204e805705c2ffecff02a147f004e95eb2) — `55107e204e805705c2ffecff02a147f004e95eb2` (main); GPL-3.0. License/README: `site/licenses/v0_stealth_handles/`.
- [TheVoronModder/MiniFridge](https://github.com/TheVoronModder/MiniFridge/tree/fc745d40f45a3a63afa98443eb7064d68bdbe79a) — `fc745d40f45a3a63afa98443eb7064d68bdbe79a` (main); GPL-3.0. License/README: `site/licenses/v0_mini_fridge/`.
- [MotorDynamicsLab/LDOVoron0](https://github.com/MotorDynamicsLab/LDOVoron0/tree/4c543a41f25372adbd4c650e5aab1d722c46461a) — `4c543a41f25372adbd4c650e5aab1d722c46461a` (v02r1); GPL-3.0. License/README: `site/licenses/v0_ldo_v02r1/`.
- [VoronDesign/Voron-Hardware](https://github.com/VoronDesign/Voron-Hardware/tree/5e5fca5761380576a8bb77f7301cdee90afa0e6e) — `5e5fca5761380576a8bb77f7301cdee90afa0e6e` (master); GPL-3.0. License/README: `site/licenses/v0_voron_hardware/`.
- [Amekyras/tulip](https://github.com/Amekyras/tulip/tree/3c463c9c45f30cc270b58dd5e62aef010c4e9ad3) — `3c463c9c45f30cc270b58dd5e62aef010c4e9ad3` (main); AGPL-3.0. License/README: `site/licenses/v0_tulip/`.

Stock V0.2 and V0.2r1 use native placement, colors, transparent panels and single-Z bed motion. The finite CAD clearance grid is distinct from nominal travel and measured machine limits. Mod sources include invalid leaves and repair/exclusion records; library geometry does not assert an installed configuration. Original editable CAD/STL and attribution files are provided in the V0 source archive.

## V2.4 size and LDO CNC references

[VCProjects/LDO_AWD](https://github.com/VCProjects/LDO_AWD/tree/946c81462a966bab11b8b9722dad83876d2b8b59), commit `946c81462a966bab11b8b9722dad83876d2b8b59`, GPLv3. Original license and README: `site/licenses/ldo_cnc_awd/`. These size-specific assemblies retain VoronDesign R2 printed XY/Z joints and use 211 native CNC drive parts. They are LDO references, not kit-identical SIBOOR AUG or ChaoticLab models. Individual extrusion/rail/plate dimensions are adjusted; hardware is not globally scaled. Editable parts, manifests, original CAD and provenance are in the V2.4 source archive.

## Lineux Hotswap

[3dfiyMyLife, Lineux Hotswap](https://github.com/3dfiyMyLife/Lineux-Hotswap/tree/f39bc28c4a563cfc3b396459e01b48810812492f)
provides the [printed parts](https://github.com/3dfiyMyLife/Lineux-Hotswap/tree/f39bc28c4a563cfc3b396459e01b48810812492f/STLs)
under [GPL-3.0](https://github.com/3dfiyMyLife/Lineux-Hotswap/blob/f39bc28c4a563cfc3b396459e01b48810812492f/LICENSE).
The viewer downloads selected original STLs on demand, checks their hashes,
and displays them individually. The preview renders the original toolhead STL.
The author credits Voron, VzBot, Vitalii3D-xyz and FYSETC for underlying designs.
See the [project notes](https://github.com/3dfiyMyLife/Lineux-Hotswap/blob/f39bc28c4a563cfc3b396459e01b48810812492f/README.md)
for individual credits. Separate hardware and firmware retain their own terms.
The selection includes print supports as supplied. It does not register a
printer installation, tool change sequence, or dock compatibility.

## Additional heads, boards and FYSETC references

- [3dfiyMyLife/Lineux-Toolchanger](https://github.com/3dfiyMyLife/Lineux-Toolchanger/tree/033836a9984ec543c6bb61394352f6f029d251c0) — `033836a9984ec543c6bb61394352f6f029d251c0`; GPL-3.0. Scope: Tiga native head assemblies, dedicated extruder brackets and archived Dragon Burner v36. Attribution files: `site/licenses/lineux/`.
- [BondtechAB/INDX](https://github.com/BondtechAB/INDX/tree/da2036945ca0d09f44704f78f1681497bcca6b48) — `da2036945ca0d09f44704f78f1681497bcca6b48`; GPL-3.0. Scope: Official simplified Smart Head, nozzle open/closed references, alternate cooling and external Link. Attribution files: `site/licenses/indx/`.
- [riley-github/Sphinx-Toolhead](https://github.com/riley-github/Sphinx-Toolhead/tree/74ce5f58fcb06aea2ddcbb48b09610cbbfbfa180) — `74ce5f58fcb06aea2ddcbb48b09610cbbfbfa180`; CC-BY-NC-SA-4.0. Scope: tLW printable assemblies only; selected mounting patterns. Hardware not fitted. Attribution files: `site/licenses/sphinx/`.
- [chirpy2605/voron](https://github.com/chirpy2605/voron/tree/cc2e749d09d7f24418f9f8c73c90bcefb1e29584) — `cc2e749d09d7f24418f9f8c73c90bcefb1e29584`; GPL-3.0. Scope: Selected Dragon Burner v8, Rapid Burner v8 and Yavoth v1 printable assemblies; hardware not fitted. Attribution files: `site/licenses/chirpy_heads/`.
- [bigtreetech/EBB](https://github.com/bigtreetech/EBB/tree/2b839d629b174dc1da4f470cd703e5b5fcb43cbe) — `2b839d629b174dc1da4f470cd703e5b5fcb43cbe`; Explicit repository license not found. Scope: EBB36 CAN V1.1 native PCB and components. Attribution files: `site/licenses/ebb36/`.
- [FYSETC/H36_Combo](https://github.com/FYSETC/H36_Combo/tree/02d45de847669560eeac9b83d0ee8fc5d6876733) — `02d45de847669560eeac9b83d0ee8fc5d6876733`; Explicit repository license not found. Scope: H36 V1.3 native PCB and components. Attribution files: `site/licenses/h36_v13/`.
- [FYSETC/H36_Combo_V2](https://github.com/FYSETC/H36_Combo_V2/tree/b4a081d3550016eb35b675a9869c067e01315675) — `b4a081d3550016eb35b675a9869c067e01315675`; Explicit repository license not found. Scope: H36 V2.0 native PCB and components. Attribution files: `site/licenses/h36_v2/`.
- [MotorDynamicsLab/Nitehawk-36](https://github.com/MotorDynamicsLab/Nitehawk-36/tree/feae221a011b71557e052a52fef90ecce21b2477) — `feae221a011b71557e052a52fef90ecce21b2477`; Explicit repository license not found. Scope: Nitehawk-36 V1.4 native PCB and components. Attribution files: `site/licenses/nh36/`.
- [FYSETC/FYSETC-VORON-2.4-R2-Pro](https://github.com/FYSETC/FYSETC-VORON-2.4-R2-Pro/tree/32e1a2626c3419a95ad026e2280996c576e358c3) — `32e1a2626c3419a95ad026e2280996c576e358c3`; Individual original-part licenses / explicit kit CAD license not found. Scope: Official full reference CAD at 250 mm. Rigid reference pose only; current kit revision and interactive Mod fit are unverified. Attribution files: `site/licenses/fysetc_v24_pro/`.
- [FYSETC/FYSETC-Voron-Trident](https://github.com/FYSETC/FYSETC-Voron-Trident/tree/867e9a3254d2a236f6f6219986824adc8dbf0b9b) — `867e9a3254d2a236f6f6219986824adc8dbf0b9b`; Reference documentation only. Scope: Repository inspected; complete assembly CAD not found. No substitute geometry registered. Attribution files: `site/licenses/fysetc_trident/`.

Native complete PCB models use each manufacturer’s source version. Unknown manufacturer terms are kept explicit, rather than applying the head repository’s license to those components. Sphinx uses CC BY-NC-SA 4.0. Printable-only configurations are marked in the viewer; their hardware has not been installed or cleared. Source STEP and editable native parts are provided in the separate v13 source archive.

## Cleaning and coordinate preview sources

- [Carrot-collective/Blobifier](https://github.com/Carrot-collective/Blobifier/tree/eee6c46f05d63742a608f8dd54d91501e61657e1) — `eee6c46f05d63742a608f8dd54d91501e61657e1`; GPL-3.0. Displayed native cleaning fixture reference selections; no printer mounting or contact geometry registered. License: `site/licenses/blobifier/LICENSE`.
- [Graylag-PD/Goose-Belt-Purger](https://github.com/Graylag-PD/Goose-Belt-Purger/tree/8384e56e294dca7d49810c7e8d1b057dcc97e0f8) — `8384e56e294dca7d49810c7e8d1b057dcc97e0f8`; GPL-3.0. Displayed native cleaning fixture reference selections; no printer mounting or contact geometry registered. License: `site/licenses/goose/LICENSE`.
- [OrnithopterX/Unified-Purge-Bucket](https://github.com/OrnithopterX/Unified-Purge-Bucket/tree/d0713aeaa14527d9671219fdc3f08132bce4dd47) — `d0713aeaa14527d9671219fdc3f08132bce4dd47`; GPL-3.0. Displayed native cleaning fixture reference selections; no printer mounting or contact geometry registered. License: `site/licenses/unified_bucket/LICENSE`.
- [VoronDesign/VoronUsers](https://github.com/VoronDesign/VoronUsers/tree/8e5067f4f6457da8a552983dd210ec48c40be2ca) — `8e5067f4f6457da8a552983dd210ec48c40be2ca`; GPL-3.0. Displayed native cleaning fixture reference selections; no printer mounting or contact geometry registered. License: `site/licenses/decontaminator/LICENSE.md`.
- [Klipper3d/klipper](https://github.com/Klipper3d/klipper/tree/461c4e3722c3a897fba1c6b3f0780a5315043842) — `461c4e3722c3a897fba1c6b3f0780a5315043842`; GPL-3.0. Pinned implementation used only to verify the independently written offline coordinate preview. No Klipper runtime, Jinja evaluation or hardware I/O is embedded. License: `site/licenses/klipper_coordinates/COPYING`.

The displayed cleaning assemblies preserve native reference coordinates. Alternative bodies, construction bodies and omitted hardware are recorded per module. Invalid Goose mounting leaves are excluded from display; original editable CAD remains in the source archive. The independent preview handles a bounded set of coordinate commands and stops at unsupported commands. Feed-based durations do not include acceleration, extrusion safety or temperature behavior.

Printed appearance corrections are explicit part identities in `site/viewer/appearance-role.mjs`; they change display colors only. Stock SB and R2 printed parts share these assignments across pages. Hardware and transparent LED lenses retain their own materials.


### Machine head registration / MGN12

V2.4 250/300/350のR2・LDO CNC参照、およびTrident 350の登録ガントリーへ、元のMGN12H固定穴（20 × 20 mm）を基準にヘッドを配置。固定SB/Xolと、6/9 mmに対応するStealthChangerのSB/Xol/JabberWockyを使用。上記の各原本commitと部品ごとのライセンスを維持。参照用リニアガイド・ドック・旧ヘッドは重複表示しない。形状は原寸を維持。

INDXは6 mm機体のレール取付プレビュー。取付板の5 mm厚に対し、Voron Tridentの元CADのM3x8ねじ4本を剛体移動して使用。ねじはVoronDesign/Voron-Tridentの既載commit、GPL-3.0。レール穴、ねじ軸、取付板とブロックの登録姿勢を照合。ベルト固定具、機体側ドック、ホーミング接点、全移動域の接触は未登録・未検証。プリント可能な完成構成とは扱わない。

追加のネイティブねじと取付登録データは独立したsource archiveに収録。他のヘッド・交換機構の原本は既載source archiveに継続収録。


### Stealthburner extruder and CPAP references

- [StealthOrbiter](https://github.com/sneakytreesnake/StealthOrbiter/tree/ff8b4a25a61a37ae45e17add0fcce7d9b76f9864), `ff8b4a25a61a37ae45e17add0fcce7d9b76f9864`, GPL-3.0. Standard V3 mount, original Orbiter V2 mockup and lever-cut SB front. The front retains the author's 3MF triangle geometry and two source seam edges; no analytic STEP conversion is asserted. Optional SHT36 assembly omitted. Existing 5015 fan reference overlaps are shown as comparison conflicts. UHF-specific front and conflicting Orbiter/CPAP combinations are not registered.
- [BondtechAB/Voron](https://github.com/BondtechAB/Voron/tree/1a0fe2449545ca532ca9a74f7d9736d42ad4b120), `1a0fe2449545ca532ca9a74f7d9736d42ad4b120`, GPL-3.0 for the LGX Lite CW2/SB mount, cover and standard CPAP front/hose mount. PCB alternatives and coincident alternative fasteners are omitted. MOS-PLUS/UHF fronts are separate designs and are not substituted. External blower and hose are not installed. Original upstream credits, including criticaldistance and ByThorsThunder, remain in the included README.

The LGX Lite drive uses Bondtech's original simplified V6 reference at `https://www.bondtech.se/downloads/STEP/LGX-Lite-Simplified-V6.step.zip`, SHA-256 `5a052105cd9b78044cb397479800c854428bf22ee965423858bbc9a3fce4d619`. Its four native mounting axes establish its pose. No separate redistribution license was supplied for this manufacturer reference. The Mod GPL does not replace manufacturer or other embedded component terms.

The existing Galileo 2 G2E and original pinned source remain in use. Its extruder placement is corrected by -0.2 mm in Y to match the original assembled carriage; the hotend and nozzle are unchanged. Source volume and topology are retained. Intersections are reported per configuration using triangle solids and bounded analytic CAD operations where tessellation seams prevent a solid test. Unresolved tests and remaining overlaps are displayed. This does not certify swept travel, threaded retention, docking, hose routing or electrical/airflow operation.

## CrownCooler and AntHead Papilio references

Discovery: [Awesome-Toolheads](https://github.com/SartorialGrunt0/Awesome-Toolheads/tree/60af9d19039bd37eb0934280b35e0b376d15f79b) by SartorialGrunt0. This index is used to locate original designs; compatibility is established separately.

- [sneakytreesnake/CrownCooler](https://github.com/sneakytreesnake/CrownCooler/tree/c60990e9af0551b5309aee0eea1a374045cc3db7), GPL-3.0 for original design; embedded component terms retained. Local license: `site/licenses/crowncooler/LICENSE`. Native CPAP + Orbiter reference head; MGN12 6 mm registration.
- [PrintersForAnts/AntHead](https://github.com/PrintersForAnts/AntHead/tree/249f64302ed1f159e79e3ee07682fea8e0644288), GPL-3.0 for original design; embedded component terms retained. Local license: `site/licenses/anthead/LICENSE`. Papilio Lite standard and developmental Leafcutter native assembly selections.
- [Papilio Belt Extruder](https://github.com/theFPVgeek/Papilio-Belt-Extruder/tree/939907cfca6d2c88d3f49f9633278825d0e1af8d), GPL-3.0. Local license: `site/licenses/papilio/LICENSE`. Papilio Lite belt drive embedded in the credited AntHead user Mod; no additional geometry substituted.

The AntHead Papilio Mod credits hartk and kevinakasam. Original source alternatives and construction bodies are selected in module metadata. Two CrownCooler carriage faces have native tolerance repairs with volume changes below 0.001 mm³. One rail screw uses a recorded rigid correction to the matching seat. The AntHead 2510 fan is registered at its native 20 mm bore axes and hotend-mount face; its small source pose offset is recorded in the module metadata. No machine-wide travel, wiring, airflow or cutter operation is certified. Corresponding native module sources and attribution are in the v16 source archive.

## Component discovery and Head Builder

SartorialGrunt0's indices were consulted to locate original designs: [Awesome-Toolheads](https://github.com/SartorialGrunt0/Awesome-Toolheads/tree/60af9d19039bd37eb0934280b35e0b376d15f79b), [Awesome-Extruders](https://github.com/SartorialGrunt0/Awesome-Extruders/tree/ed451da4ab176daa55259d8e62707bb700b79793), and [Awesome-Hotends](https://github.com/SartorialGrunt0/Awesome-Hotends/tree/914a1f57f4414b9098300edecdcaf9885af37d97). The component-first workflow was informed by [ToolheadBuilder](https://github.com/SartorialGrunt0/ToolheadBuilder/tree/7793af41c330b57d78860624deb8f27e0fabf0b7). This viewer's Builder code is independently implemented. Upstream code, descriptions and component metadata are not redistributed from those indices. Shared mounting patterns are discovery hints; only this viewer's registered assemblies produce 3D choices. Module sources and their licenses remain attributed individually. Visible CAD instance counts are not purchasing quantities.

The Monolith workbench joins its 32 native gantry assemblies to registered StealthChanger heads with dedicated inverted-belt keepers. Four native MGN12 bore axes and the shuttle rear datum plane register the head to the native Monolith block, with a measured axis error below 0.00001 mm. Reference rails, blocks and docks in the head module are hidden to avoid duplicate hardware. This is a gantry/head comparison; complete printer-frame replacement, belt tension, docking and full travel remain unverified.

## Armchair Heavy Industries native references

Models labelled 「サポート省略モデル」 omit inspected manufacturing supports: separate A4T cowling supports; embedded v22 support solids in MGN9 carriages, selected hotend mounts, BlackBird Medium right rear and Mjolnir Medium/Long ducts; the separate toothed support in Escapement Core STL. Remaining native bodies, holes, positions and selected STL triangles are preserved. Module metadata and the source archive identify omitted bodies. Disconnected cavity surfaces are retained. Display geometry is distinct from original printable files.

- [Armchair Heavy Industries / Archetype](https://github.com/Armchair-Heavy-Industries/Archetype/tree/152709791048d67aab45ea7b774cc16c2a25efd0), CC-BY-NC-SA-4.0. Local terms: `site/licenses/ahi_archetype/LICENSE`.
- [Armchair Heavy Industries / A4T](https://github.com/Armchair-Heavy-Industries/A4T/tree/e1fc27113bb3061458f528db837d517c35e0b88a), CC-BY-NC-SA-4.0. Local terms: `site/licenses/ahi_a4t/LICENSE`.
- [Armchair Heavy Industries / Escapement](https://github.com/Armchair-Heavy-Industries/Escapement/tree/d1c5f5759689e90e0259ba87ba51f0aff4600700), GPL-3.0. Local terms: `site/licenses/ahi_escapement/LICENSE`.
- [Armchair Heavy Industries / Sharketype](https://github.com/Armchair-Heavy-Industries/Sharketype/tree/4bb5c9ac905f9c9497376938ada0b4d81a1c14e8), CC-BY-NC-SA-4.0. Local terms: `site/licenses/ahi_sharketype/LICENSE`.
- [Armchair Heavy Industries / Trailhead-XY-Joints](https://github.com/Armchair-Heavy-Industries/Trailhead-XY-Joints/tree/4db7d43243bc062770d7d2c80fe34ef12d3f7712), GPL-3.0. Local terms: `site/licenses/ahi_trailhead_xy_joints/LICENSE`.
- [Armchair Heavy Industries / ADXL-Mounts](https://github.com/Armchair-Heavy-Industries/ADXL-Mounts/tree/ca43dbebf7612535773cf8db3a1dabcad308a255), GPL-3.0. Local terms: `site/licenses/ahi_adxl_mounts/LICENSE`.

Archetype uses the original v22 public CAD assembly: BlackBird (including the source Forbidden long variant), Breakneck, Mjolnir, Zephyr ducts and Atrocity. Mutually exclusive hotends, drives and probe mounts are selected in native coordinates. The duplicate Sherpa Mini front, construction cutters, unused LED fixtures and external CPAP hose example are omitted. This source CAD is distinct from the repository’s current printable parts; the author warns that its web configurator is outdated. Native intersections and uncertain tests remain visible. Bed-clearance metrics use tessellated surfaces, not the loose analytic bounding boxes of trimmed curves. Beacon Rev D is a geometric reference: coil height and metal keepout are unverified.

A4T retains the original cowling, duct and WW-BMG printed references. Its Rapido v1 HF and Chube Compact standalone mechanical assemblies now include dual 4010 blowers, a 2510 axial fan, a 30-part Sherpa Mini and native mounting fasteners (61 and 55 display parts). Six cowling printing supports are omitted; remaining body dimensions are preserved. LEDs, backflow inserts, board and carriage remain absent. Original cowling/duct and Chube cartridge contacts are disclosed; machine installation, travel, wiring and cooling performance are unverified. The author excludes stock Cartographer CNC mounts and documents front idler constraints. A4T, Archetype, Xol, Voron and manufacturer components retain their separate pinned sources and licenses. Native placed BREP bodies and part metadata are included in the viewer-v53 source archive.

Escapement and Sharketype provide printable STL housing references, not complete extruder CAD. Sharketype credits Kayosmaker, Derpimus and Churls and excludes Breakneck. Trailhead’s native 1515/2020 and 6/9 mm variants and AHI ADXL/KUSBA mounts are separate part references. Their sources retain individual licenses, including noncommercial restrictions where applicable. Embedded manufacturer parts retain their original terms.

## Chube and Tricorn native references

Tricorn Long and Short use [tricornhotend/tricornhotend.com](https://github.com/tricornhotend/tricornhotend.com/tree/f168fa61d58885fe6a146c9e7d3626e430822a00), pinned CAD SHA256 in each module, under CC0-1.0 (`site/licenses/tricorn/CC0-1.0.txt`). Original geometry and source alternatives remain distinct. The README length figures differ from this pinned CAD; the manufacturer dimensions are not adjusted to match prose. Thermistor and wiring are absent. Only Long is registered to Sphinx dedicated mounts; Short has no registered head mount.

[Chube manufacturer integration references](https://chubehotend.com/integrations) provide Compact CAD and Air/Conduction integration surfaces. Retrieved documentation does not state redistribution terms (`site/licenses/chube/NOTICE.txt`); no permissive license is assigned to hotend geometry. Compact uses the dedicated [VoronDesign SB CW2 cartridge](https://github.com/VoronDesign/Voron-Stealthburner/tree/8bcb9c246fac19d8ac03931ef97fa07c5e5f0f2b/CAD/Printheads), GPL-3.0, and [A4T dedicated Xol-carriage cowling and duct](https://github.com/Armchair-Heavy-Industries/A4T/tree/e1fc27113bb3061458f528db837d517c35e0b88a), CC-BY-NC-SA-4.0. A4T is a support-omitted model: six separate source manufacturing supports are excluded. Remaining bodies retain dimensions. At the v18 snapshot, A4T extruder/fans/LEDs/carriage/probe/mount screws and Sphinx extruder/CPAP hardware were absent. The v19 Sphinx additions are described below. Native static intersections and source integration-body overlaps are retained and disclosed. Air/Conduction are open integration-surface references without machine/head registration. TeaKettle source variants remain separate from current Chube Compact.


## Sphinx tLW assembled hardware

The original [riley-github/Sphinx-Toolhead](https://github.com/riley-github/Sphinx-Toolhead/tree/74ce5f58fcb06aea2ddcbb48b09610cbbfbfa180) Voron/Monolith mounting parts use CC-BY-NC-SA-4.0 (`site/licenses/sphinx/LICENSE`). Eight assembled references use the author's dedicated Tricorn or Rapido UHF body, the existing Tricorn Long source, and the original [Annex Engineering Sherpa Mini Release 2 Rev1](https://github.com/Annex-Engineering/Sherpa_Mini-Extruder/tree/e95e98dcb83f523c33f022acfd5be4893082ae3c), source STEP SHA256 `4191b448e17622d4d29d95c8d5237f4a4f4c74aef5d128862d2f7b83e5192ea2`. Annex's EULA remains in `site/licenses/annex_license/LICENSE.md`; embedded hardware terms are separate. Standard-front Short/Long idlers are alternatives. The K-front intersects the original head prints and is excluded; the installed printed housing is not a CNC product model.

The Rapido 2 UHF hardware is the acquired [SIBOOR kit](https://github.com/Lzhikai/SIBOOR-Voron-Trident-June/tree/2dccffff009af5eb511ff6a6bbbdd8a3e8ec5ef3) subassembly, kit STEP SHA256 `0c8eeb356bd3809dee9c0909d182262b714048eaa98bad1da90d33c0d5b1f88e`. Its orientation preserves all 30 acquired native bodies and clears the heater connections against the dedicated Sphinx body. Phaetus documentation remains separately attributed; this is not a claim that the installed geometry came from Phaetus's standalone STEP. Retrieved kit CAD has no explicit redistribution license; no new permissive license is assigned.

Four Voron variants have a 6 mm machine placement at native MGN12H mating planes/axes. Four complete Monolith head variants are registered to the native MGN12 face and four axes across 32 gantries. Belts stop at the head entrance; the clamp-internal return route remains unregistered. A minor supplied motor/bracket intersection is disclosed. Generated PTFE tubes are interface references with unspecified insertion/cut lengths. Blower, hose, board, probe, mounting screws and wiring remain absent. Static native checks do not certify whole travel or sensor clearance. See [Sphinx assemblies](SPHINX_ASSEMBLIES.md) and the v19 native source archive; original authors retain their individual terms.

## FilamATrix and MadMax native assemblies

[FilamATrix](https://github.com/thunderkeys/FilamATrix/tree/eefd18fe21a0bcfcb08b4f6f3735ef200cbcb4a3), native v5 assembly, is the credited derivative of sorted01/Filametrix and IRTrail/G2E-Filametrix. Original VORON, Galileo, JaredC01 and ArmoredTurtle credits remain applicable. GPL-3.0 is retained in `site/licenses/filamatrix/LICENSE`; embedded hardware retains its original terms. Dedicated CW2/G2E housings, cutter hardware and hotend cartridges replace ordinary SB parts. An inspected independent CW2 bridge support, optional Rapido groove adapters and unrouted heater leads are omitted and recorded in module metadata. Native bodies remain at original dimensions.

[MadMax](https://github.com/zruncho3d/madmax/tree/277a63cbb696f937fbf9d883a8d8c46a658cd6d9), v11 MGN9H/MGN12H interfaces and Andrewmcgr Xol/A4T user Mod, retains GPL-3.0 in `site/licenses/madmax/LICENSE`. The registered Xol / Sherpa Mini / Rapido 2 UHF assembly uses separately pinned Xol and manufacturer references. Original VORON M3x8 rail screws are placed at native counterbores. Source interfaces, static bodies and machine placement are distinct from cutter actuation, docking, full travel and sensor clearance, which remain unverified. See [assembly scope](CUTTERS_MADMAX.md).


## INDX passive-tool bank and Monolith mating interfaces

[BondtechAB/INDX](https://github.com/BondtechAB/INDX/tree/da2036945ca0d09f44704f78f1681497bcca6b48), GPL-3.0, supplies the Smart Head, native passive tool and 2020 community dock. The bank uses one active tool and distinct parked tools at 41 mm pitch. Seven nozzle specifications share the simplified external reference; individual bores are not modeled. Original dock hardware and tool dimensions are retained. Additional crossbars use the original VoronDesign/Voron-2 GPL-3.0 profile at `a192410e27ea345644ae5c4b29b4c9c40cbe1a73`. See [INDX scope](INDX.md) and the v22 editable source archive. Trident generic placement remains a non-printable reference because nozzle contact exceeds the native Z guide limit.

Monolith keepers are translated with their corresponding shuttle and registered using the native mating face around the fixing axes, rather than a bounding-box lip. Their existing DraftShift/StealthChanger GPL-3.0 and BT123 credits remain. Reference rails and blocks share that datum. Fixed Sphinx heads retain the separate Sphinx, Annex, Tricorn and acquired hotend terms above. Mounting and static contact checks do not certify the full belt clamp path, docking or complete travel.


## Micron native assemblies

[PrintersForAnts/Micron](https://github.com/PrintersForAnts/Micron/tree/f76aa28767211ddfee2e30290aadcea3c45f8513), pinned at `f76aa28767211ddfee2e30290aadcea3c45f8513`, retains GPL-3.0 (`site/licenses/micron/LICENSE`) and embedded component credits recorded in source provenance. Micron 120 combines the R1 v4 body with the original RC8 AntHead registration; Micron Plus 180 uses the RC8 root v98 assembly. AntHead / Wristwatch G2 / Revo Voron is the installed example. Both retain fixed beds and separate Z, YZ and XYZ groups. Flexible geometry remains source-pose only. Original static contact candidates and reduced native rail display limits are disclosed; they do not certify collision-free travel or homing. The models do not represent exact LDO kits. LDO component references remain uninstalled. Selected assembly STEP and editable native sources are available in viewer-v23. See [Micron scope](MICRON.md).

The v23 V2.4 door source archive replaces native latch placements for 250/300/350 printed and LDO references, preserving the VoronDesign GPL-3.0 source and original rigid geometry. Remaining parts are in the full v13 archive.


## Trident 250 / 300 native size assemblies

The v24 archive retains [VoronDesign/Voron-Trident](https://github.com/VoronDesign/Voron-Trident/tree/a8628f48546948ce1fc15511b7765b7f31f80722), GPL-3.0, and embedded component credits. Size-specific bases and R2 gantries preserve rigid hardware and native rail hole pitch. Browser handle placements retain their original source author and terms; original native handles remain in the earlier source archive. Existing toolbank limits are unchanged. See [geometry and viewer checks](TRIDENT_SIZE_COLOR_QA.md).


## Crossant-235

[Crossant-235 by Pole Engineering and contributors](https://github.com/Pole-Engineering/Crossant-235/tree/e9409a087233f3ec95354594fe9b9cd9357b4ac5) retains [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Revision `e9409a087233f3ec95354594fe9b9cd9357b4ac5`, V0.6 archive with V0.5.4 root. The selected Leadscrew-Z / Sherpa Mini / source Goliath assembly has 2,177 named native parts and 10 explicit reference surfaces. Changes include axis normalization, source topology repairs, left Z nut placement correction, rendering conversion, source-preserving belt motion and chain routing. The original WIP head, mixed Goliath Air/Water labels, original contact findings, incomplete Belted-Z and unverified alternative mounts remain disclosed. All 3,336 buffer views are byte-identical to the prepared native GLB. Software licensing does not relicense the CAD or meshes. See `site/licenses/crossant/NOTICE.txt` and the separate [model asset repository](https://github.com/Psych0h3ad/3d-print-rig-crossant-models).

Selected V0 Mod installation transforms and replacement identities are documented in `docs/V0_INSTALLATIONS.md`. The original source dimensions, provenance and license terms are retained. Stealth Handles require stock-panel clearance; Picobilical is a mounting-plate view.

The MIT-licensed Three.js OrbitControls include local pointer-cancellation and capture-loss recovery changes. The original license notices are retained.

## Viewer v45 additions

[Trident Stealth Skirts](STEALTH_SKIRTS.md) uses PrintStructor model 670769, updated 2024-05-05, under GPL-3.0. Original preferred editable CAD/STLs, native registrations and remix credits are supplied separately in the release source archive. VORON hardware retains its original terms.

[Sphinx archived generations](SPHINX_ASSEMBLIES.md#archived-v3-and-single-inlet) come from riley-github/Sphinx-Toolhead commit 74ce5f58fcb06aea2ddcbb48b09610cbbfbfa180. Separate component licenses remain in force. Ten V3 static assemblies and one incomplete Single Inlet reference are documented with distinct checks and limitations.

## StealthChanger fixing references

The four printed-shuttle/Keeper modules use native M3×12 bolt geometry from [DraftShift/StealthChanger](https://github.com/DraftShift/StealthChanger/tree/50e3c769297b273ac390fb33b455aa7f4dfe3099) DragonBurner backplate CAD and native M3×14 geometry from [PrintersForAnts/AntHead](https://github.com/PrintersForAnts/AntHead/tree/249f64302ed1f159e79e3ee07682fea8e0644288) Papilio assembly CAD. GPL-3.0 and embedded component terms remain applicable. Original preferred CAD, current editable assemblies, native bodies and retained licenses accompany viewer-v47. Printed source geometry is unchanged. Monolith's selected bolt length is a CAD depth reference; residual head/counterbore interference and unverified mechanical requirements are disclosed in [attachment scope](STEALTHCHANGER_MOUNTS.md).


## E3NG hotend changer

[emna2881/E3NG-Toolchanger](https://github.com/emna2881/E3NG-Toolchanger/tree/25d250b3b00b146769373d5a5c3e9e446ebff19c), commit `25d250b3b00b146769373d5a5c3e9e446ebff19c`, supplies the public `E3NG_ToolChanger_MOD1 v10` Beta assembly. The upstream project declares CC BY-NC-SA 4.0; its full license is retained in `site/licenses/e3ng_toolchanger/LICENSE`. E3NG is designed by [RH3D](https://github.com/RH3D/E3NG/tree/095edee85eb7c813bdcdc25489f05e884cccad91). Upstream credits [zruncho3d/Nudge](https://github.com/zruncho3d/nudge) and the extruder inspiration [Irbis3D/MedusaHC](https://github.com/Irbis3D/MedusaHC). Embedded purchased hardware retains its individual original terms; the mod license does not grant a new permissive license to those components.

The display retains all 1,477 native placed leaves and selects alternative EBB36/42 mounts, pin/bolt pivots, idler arms and dedicated Beta/v1.2 Y blocks independently. It includes the TZ-V6 3.0, 3010 fan, two 4010 blowers, BMG drive and six native dock slots. Printed-part, fan, motor and extrusion display colours are adjusted; geometry is tessellated without shape healing or dimensional changes. One invalid EBB42 component is retained and disclosed. The source bracket span is 407.2 mm; the author specifies 407 mm for assembly. The viewer does not conceal this discrepancy or certify docking, bed/frame clearance, moving travel or G-code.

The complete RH3D v1.2 / v1.2S printer assembly is not included. That CAD is distributed by the author as a supporter extra. Original public printable files and matching S/M/L hotend, cooling and probe designations remain linked from [RH3D](https://rh3d.xyz/E3NG_v1_2/standard/files). No print-support removal is claimed for this imported mod assembly. CAD and derived geometry terms are separate from the application code license.

## Rapido X

[Phaetus/Rapido-X](https://github.com/Phaetus/Rapido-X/tree/bc1207931f3d0f51955f3dc03a226a77a79d6581) supplies the native hotend STEP and dedicated SB front/rear mesh mounts. The repository does not declare an explicit CAD redistribution license; the manufacturer retains its rights. This CAD is not covered by the application license or by the separate GPL-3.0 Voron common parts and CC-BY-NC-SA-4.0 Sphinx printed parts. The original and prepared source geometry, original/placed mount meshes and separate notices accompany the release. [Mounting scope and measured clearance](RAPIDO_X.md) describe the omitted GrooveMount adapter, native-trim preparation, mesh-only SB mounts and static Sphinx checks. No embedded print-support removal is claimed for these two original mount meshes.

## Yavoth assemblies

[Yavoth assembly scope](YAVOTH.md) documents the original chirpy2605 Yavoth v1 cowls and width-specific Alternative Voron Mounts carriages, pinned to cc2e749d09d7f24418f9f8c73c90bcefb1e29584. The preview includes original Sherpa Mini R2, Orbiter V2, Rapido v1 HF/UHF and fan reference bodies. GPL-3.0, CC BY-NC-SA 4.0, the Annex EULA and embedded hardware terms retain their component-specific scopes; no common CAD license is assigned. Native contact measurements, omitted support/fasteners and preferred author CAD accompany the viewer-v59 source archive. See site/licenses/yavoth_assembly/NOTICE.md.


The Crossant Backpack covers are derived from `DXFs/Backpack/leftpanel.dxf`, `rightpanel.dxf` and `rearpanel.dxf` at the revision above. Their outer profiles are unscaled; side panels are transparent and the rear is opaque. Preview spacers avoid gantry-end contact, the rear panel is registered to the existing filter gap and cable ports, eight filter holes match native screw axes, and Grommet C is moved into its DXF slot. DXFs do not specify thickness; 2/3/4 mm is selectable for visualization. Additional panel screws/nuts and physical mounting remain outside the verified scope. Front/top DXFs are absent.


## Trinity Crossbow

[Trinity Crossbow source assemblies](TRINITY_CROSSBOW.md) pin Martin-Ivanc's
`231a16281d6d34b1b3b0ee8b65ae0b4f00fde7e7`, WV-design's
`d17a5c9fad6f21fd4a3a9869d498656b4b03d1dc` and DW-Tas's
`5395af65bed8c26566069b7009b9a7f8b7a05bb5`. Printed modifications retain
GPL-3.0, Crossbow CNC geometry CC BY-NC-SA 4.0 and native Annex Sherpa Mini R2
its original EULA. Prooda's Chube adaptation is credited. Manufacturer geometry
keeps its own terms. Original sources, versions, transformations, helper omissions
and six duct repairs are recorded in the asset metadata and
[notice](../site/licenses/trinity/NOTICE.md); the application license does not
relicense CAD. These are assembled source heads, not registered printer mounts.

## HYDRA source parts

[HYDRA by boothyboothy / Boothy](HYDRA.md) uses author STEP files from Printables model 169197, files updated 2022-04-13, under CC BY-NC-SA 4.0. Seventeen individual printed parts are displayed. Five sacrificial nut-hole membranes are removed from the Ender-3 bases; the manifest records the cuts. Machine installation, hardware and automatic docking are not registered. Original source hashes, versions and display transformations are retained; the application license does not relicense these models.

## EVA source toolhead assemblies

EVA is by Paweł Kucmus. Complete EVA 2.x V-Minion and EVA 3.x V-Core 3.1 source assemblies are by Rat Rig, distributed under their exact CC BY-NC-SA 4.0 notices. Original component identities and native placements are retained; geometry is tessellated/extracted for viewing, with recorded purchased-polymer material overrides. No identified built-in supports were removed. Exact source CAD revisions, SHA-256 identities and license references are in [EVA sources](../site/EVA_SOURCES.json); assembly scope and unresolved patch versions are in [EVA assemblies](EVA_HEADS.md). Individual upstream components retain their own applicable terms.

### Homepage Trident render

The homepage shows a PNG exported by the registered `voron_trident_350`
viewer with `trident_r2__stealthburner__revo_voron__cw2`, then cropped to its
transparent bounds and encoded as WebP. It uses the existing VORON Trident
model and its original terms; no new model geometry or generative illustration
is introduced. Original source: [VORON Design](https://github.com/VoronDesign/Voron-Trident).

### PopStation Mini rubber-pad references

The four exterior pad meshes are original, approximate layout references
based on BIQU's public [installation images and overall dimensions](https://neo.bttwiki.com/en/docs/more-series/pop-module/popstation-mini/).
They are separate from the supplied cabinet CAD. Their detailed dimensions,
receiver fit, fastening and load capacity have not been qualified.
The supplied cabinet STEP remains excluded from downloads and source archives.
