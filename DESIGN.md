---
name: 株式会社Hi-Fi コーポレートサイト
description: 線で描いたイラストが、見る人の手の動きに応えて動くHP（案・2026-12-14）
colors:
  paper: "#F3F5F7"
  paper-raised: "#FFFFFF"
  ink: "#1B2A41"
  ink-soft: "#4A5A72"
  fill-sky: "#BFD6F2"
  fill-sage: "#C9DEC8"
  lamp: "#FFB020"
  lamp-ink: "#8A4F00"
typography:
  display:
    fontFamily: "Zen Kaku Gothic Antique, sans-serif"
    fontSize: "clamp(2.25rem, 5vw, 4rem)"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0.02em"
  heading:
    fontFamily: "Zen Kaku Gothic Antique, sans-serif"
    fontSize: "clamp(1.5rem, 2.6vw, 2rem)"
    fontWeight: 700
    lineHeight: 1.45
    letterSpacing: "0.02em"
  body:
    fontFamily: "BIZ UDPGothic, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.9
    letterSpacing: "0.03em"
  small:
    fontFamily: "BIZ UDPGothic, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.7
rounded:
  sm: "6px"
  md: "14px"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "16px"
  md: "32px"
  lg: "64px"
  xl: "128px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper-raised}"
    rounded: "{rounded.pill}"
    padding: "16px 32px"
  button-primary-hover:
    backgroundColor: "{colors.ink-soft}"
  button-secondary:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "16px 32px"
  card:
    backgroundColor: "{colors.paper-raised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "32px"
---

# Design System: 株式会社Hi-Fi コーポレートサイト

状態：**案**（2026-12-14）。りょうの参考画面5枚と「漫画というか、実写ではなく、動くイラスト形式が好き」を受けて作成。ヒーローの中身（何を描くか）は未決で、この文書は「どう描くか・どう動かすか」だけを決める。

## Overview

線で描いたイラストが主役のHP。絵は飾りではなく「Hi-Fiの仕事の中身」を描き、見る人のマウスや指の動きに応えて動く。

参考5枚から取ったもの・取らないもの：

| 参考 | 取る | 取らない |
|---|---|---|
| ① 鉛筆線画の扉 | 「触ると開く」入口の作り | 鉛筆の荒い質感（印刷すると汚れて見える） |
| ② 島の地図 | 絵の中を探検できる作り | 色数と密度（銀行・公庫から見て騒がしい） |
| ③ 黒線の人物 | 線の太さが一定で迷いがない描き方、大きな文字 | 白黒だけ（温かみが足りない） |
| ④ 本の山 | 線＋少ない色の塗り | 文芸寄りの雰囲気 |
| ⑤ 2色の線画＋ツール画面 | 絵の中に実際のツール画面を置く見せ方 | 緑と黄の配色（他社の色） |

⑤の「絵とツール画面を一緒に見せる」は、「AIをちゃんと使っている」を目で見せるいちばん直接の方法なので、ヒーローの候補として最優先で残す。

## Colors

色は「紙・墨・塗り2色・灯り1色」の5系統だけ。

### Primary
- **ink `#1B2A41`**：線・文字・主ボタン。真っ黒ではなく紺の墨。今のHPの紺と同じ系統で、銀行向けの落ち着きを保つ。

### Neutral
- **paper `#F3F5F7`**：地。少し青みのある白。黄ばんだクリーム色は使わない（よくある型になるため）。
- **paper-raised `#FFFFFF`**：カードや吹き出しの面。

### Secondary（イラストの塗り）
- **fill-sky `#BFD6F2`**：空・画面・機械など「仕組み」側の塗り。
- **fill-sage `#C9DEC8`**：植物・人の服・室内など「暮らし」側の塗り。

### Tertiary（灯り）
- **lamp `#FFB020`**：1画面に1か所だけ。「ここが変わった・ここが動く」を示す印。今のHPのランプ色を引き継ぐ。
- **lamp-ink `#8A4F00`**：明るい地の上で灯り色の文字が要るとき。

### Named Rules
- 塗りは平らに塗る。グラデーション・ぼかし影・光沢は使わない。
- 影が要るときは ink の透明度20%で、形をずらした平らな影を1枚だけ。
- lamp を2か所以上で使わない。

## Typography

和文2書体だけ。

- **Zen Kaku Gothic Antique**（見出し）：角が少し丸い明快なゴシック。手描きの線と並べても硬すぎず、幼くもない。
- **BIZ UDPGothic**（本文）：読みやすさを優先して作られた書体。中小企業・福祉の経営者層が小さい画面で読んでも崩れない。

### Hierarchy
- 見出しは1行20字以内を目安にする。本文は1行35〜40字以内。
- 英字の小見出しを日本語見出しの上に飾りで付けない。
- 見出しの中の一語だけ色や太さを変えない。
- 本文は16px未満にしない。注記でも14px未満にしない。

## Layout

- 1画面に「絵1つ＋言葉1かたまり」。絵と文字を重ねない。
- PCは絵を右か全面、文字を左寄せ。スマホは文字→絵の順に縦に積む。
- 余白は spacing の倍数だけ使う。区切り線より余白で分ける。
- 左右の余白：スマホ16px以上、PC64px以上。

## Elevation & Depth

- 立体感は線と平らな影で出す。ぼかした影（box-shadow のぼかし）は使わない。
- カードは ink の1.5px線で囲む。

## Shapes

### イラストの描き方（この文書でいちばん大事な決まり）
- 線の色は ink だけ。線の太さは表示幅1000pxのとき2.5px、全部同じ太さ。
- 線の端と角は丸める。
- 人物は大人の体つき（頭身6以上）。子ども向けの丸い二頭身にしない。
- 描き込みは「何を伝えるか」に要る物だけ。背景を細かく描き込まない。
- 1つの絵の中の要素は15個以内を目安にする。
- 絵は部品ごとに分けて作る（動かすため）。1枚の画像に焼き込まない。

### 角の丸み
- ボタンは pill、カードは md、入力欄は sm。

## Components

- **主ボタン**：紺地に白文字、丸い端。押せる物は必ずこの形か、下線つきの文字。
- **カード**：白い面に紺の細線。並べるときも同じ形を4つ以上並べない。
- **絵の中の吹き出し**：白い面＋紺線。中の文字は本文書体。

## Motion（動き）

- **マウスに応える動き**が主役。絵の奥と手前を少しずつずらす、人物の目や顔がマウスの方を向く、触れた物が少し動く。
- **勝手に動く物は1画面に1つまで**（湯気・時計の針など小さく、ゆっくり）。
- 読み込み時の登場演出は、ヒーローの1回だけ。各段落がふわっと出てくる演出は付けない。
- スマホでは、マウスの代わりにスクロール位置と指で触れた位置で動かす。
- 動きを減らす設定の人には、止まった完成の絵を見せる。
- 動きの速さは0.2〜0.6秒。跳ねる動きは触ったときの反応だけに使う。

## Do's and Don'ts

| する | しない |
|---|---|
| 絵で仕事の中身（ツールが業務の中でどう働くか）を描く | 業種ごとに絵を分ける（2026-11-30 りょう判断） |
| 絵の中に実在するツール画面の見本を置く | 部品・装備・アイテムがくっつく表現（同上「しょぼく見える」） |
| 色は5系統、灯りは1か所 | 色の多い賑やかな地図、ネオン、グラデーション |
| 大人の体つきの人物 | 二頭身・子ども向けの絵柄 |
| 数字は実績として確認できたものだけ | 冗談・ふざけた言い回し |

## 未決（りょうに見てもらってから決める）

- ヒーローに何を描くか。
- 絵の作り方。第一候補は「線と色の決まりに沿ってコードで描く（SVG）」。部品ごとに動かせて、費用がかからない。描き込みが足りないと分かったら、画像生成で部品ごとに作る方法に切り替える。
