# Trend Radar の共通テンプレート

本誌は静的な1ファイル。記事・画像・月別データを埋め込むため、過去号も後から同じ状態で開けます。Node.js 20以降の標準機能のみを使用。インストール作業はありません。

## 毎号の入力

リポジトリのルートで作業します。D は発行日を表す YYYY-MM-DD です。前号を読む際は原稿と調査記録の両方を参照してください。

| ファイル | 入れるもの |
| --- | --- |
| `weekly/D-issue.json` | [原稿の例](../weekly/2026-12-16-issue.json)。表紙、特集、次の芽、答え合わせ、各欄の導入と注記 |
| `weekly/D-evidence.json` | [データの例](../weekly/2026-12-16-evidence.json)。買い物、音楽、各月の集計、候補の追跡。商品や楽曲をここに一度だけ入力 |
| `weekly/D-research-audit.md` | その号の根拠、比較条件、掲載判断、未確認点、次回確認項目 |
| `weekly/D/` | 写真や図を使う場合のみ。権利を確認した素材と出典 |

### 記事の書き方

- `date` と `checked` は D に一致させます。`cutoff` は情報の締切。`edition` は号の表記。`storyTab` は目次用の短い語。特別号の曜日や前号の期間を残さないでください。
- `cover` は巻頭、`stories` は配列、`seeds` は先頭が見開きでその後は2列、`answer` は前回の検証。各記事に `title`、`body`、`links`、`more` を入れます。特集は `tag`、巻頭には `deck` も必要です。
- 本文は段落の配列です。文字列、`{"heading":"小見出し"}`、`{"tryIt":"試し方"}`、`{"label":"目安","tip":"費用と時間"}` を使えます。改行は `\n`、マーカーは `==語句==`、強調は `**語句**`。生のHTMLは文字として表示されます。
- `links` は `[["作例を見る","https://…"]]` の形式。`more` は折りたたみ用の `label`、`body`、`links`。原典の確認、対象者の属性、写真の権利、広告との区別は編集時に確認します。自動テストは情報の真偽やリンク先の現況を判定しません。
- `visual` は記事単位。写真・図は `{"type":"image","file":"photo.webp","alt":"図の内容","caption":"出典・説明"}`。英数字のファイル名で WebP、JPEG、PNG、SVG に対応。通常の選択肢として `{"type":"print","headline":"短い発見","caption":"ひと言","tone":"mint"}` も使えます。色は blue、peach、mint。省略時は記事タグを使います。`pen` は12月16日の専用企画です。
- 買い物は `shopping` の1件が1テーマ。`n` は比較商品を全角スラッシュの前後に半角空白を入れて区切ります。`productCount` で商品数も指定可能。`amount` は円単位の最低表示価格、不明なら null。`checked` は個別確認日が異なる場合のみ。`kind` は rank（実売・予約等）、voice（口コミ・実践）、other。未指定なら `signal` から分類。目標に足りない号は再調査し、なお不足なら `shortfall` に理由を記載。調査記録にも残します。
- `music` の各曲は曲名、歌手、根拠の要旨、海外の使用例、根拠URL、Spotify URL の順。`musicNotes` と `musicDetail` は原稿側。`candidates` には初見日、対象、反証、仮説、根拠、追跡日と結果を保持します。

## 生成と検証

```sh
D=2026-12-16
node template/verify.cjs "$D"
node template/build.cjs "$D" --preview
node template/build.cjs "$D" --write
node template/build.cjs "$D" --check
```

1. 発行予定日に D を変更。検証では本誌に加え、画像や専用企画のない号、件数変更、年越し、異常データをメモリ内で試します。
2. プレビューは `preview.html` のみに出力します。ローカルHTTPで `template/qa.html?preview&date=YYYY-MM-DD` を開くと、スマホ3幅とPC幅でテストできます。日付は置換してください。
3. `--write` は検証後、日付が進むと前号を `weekly/前号日付-effective-index.html` に退避。同内容で再実行できます。保存済みの別内容には上書きしません。最新号の再生成は同じ日付を指定。`--check` は再生成した内容と index.html の完全一致を確認します。
4. 新号の入力、素材、退避した前号、生成した index.html を一緒にコミット。プレビューとテスト用の仮原稿は含めません。[公開版の表示テスト](https://aoblueee.github.io/trend/template/qa.html)で日付、本文、比較、画像、音楽、月別表示を確認します。過去の日付付き検証ファイルは各号専用です。

## 保守

`build.cjs` が誌面を組み立て、`style.css` が紙面の体裁、`app.js` が比較・音楽・グラフを担当します。専用企画のコードは該当号だけに読み込みます。`history.json` は移行前の2026年7〜11月を保存した固定資料です。以後は各月の最後の発行分の調査データから自動集計します。過去の入力一式と旧号を保存し、月初に手作業で月を追加する必要はありません。
