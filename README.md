# 花屋 ついたち（制作実績デモ）

くるっくstudioの制作実績として作った、架空の花屋のサイトです。毎月1日に店の花が入れ替わる、という店の決まりを軸にしています。

## 見る
公開URL：https://nisnek.github.io/tsuitachi-flower-shop/ （GitHub Pages）

手元で見るときは、親フォルダで `python -m http.server 5500` を動かし、`http://localhost:5500/Tsuitachi/` を開きます。
公開に必要なのは、HTMLファイル・`products/`・`assets/` だけです（`tools/`・`data/`・`templates/` は不要）。

## ページ
| ページ | 内容 |
|---|---|
| index.html | トップ |
| flowers.html | 商品一覧（種類・用途・予算の絞り込み、並べ替え） |
| products/*.html | 商品詳細 18点 |
| occasions.html | 用途別の提案 |
| order.html | 注文フォーム（商品の注文とオーダーメイド） |
| shop.html | 店舗とアクセス |
| news.html / ranunculus.html | お知らせ / 1月の花の特集 |
| guide.html | お届け・お支払い |

## 直す
文章と価格は `data/`、ページの形は `templates/`、見た目は `assets/css/site.css` です。HTMLは自動で作られるので直接は編集しません。

```
python tools/build.py   # HTMLとフォントを作り直す（Python 3.9、Jinja2、fontTools）
python tools/check.py   # リンク・画像・alt・見出し・文字の濃さを点検
```
写真を差し替えるときは `tools/` の中で `python images.py 名前`、トップの切り抜きは `python hero_matte.py` です。元写真（`tools/originals/`）は容量が大きいためGitHubには入れていません。
公開中のサイトの更新は、ビルドと点検のあとに commit して push します。

## 知っておくこと
- **注文は送信されません。** 決済・メール送信・在庫・会員機能はありません。画面にもデモと書いてあります。
- 店名・住所・電話番号・価格・お客様の事例はすべて架空です。
- 検索結果に出ないよう `templates/base.html` に `noindex` を入れています。検索に載せるときはその1行を消してビルドします。
- 注文フォームの日付は開いた日から計算しますが、特集・お知らせ・年末年始の休みは2027年1月向けの固定の内容です。季節が変わったら `data/` とテンプレートを更新します。
- 写真とフォントの出典は `CREDITS.md` にあります。
