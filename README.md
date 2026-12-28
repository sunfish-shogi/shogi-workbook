# ShogiWorkbook

An interactive app for learning shogi, from basic rules to essential tactics.

## Development

```bash
npm ci
npm run dev
```

## Quiz editor

```bash
npm run edit
```

問題を手元で確認・修正するためのツールがブラウザーで開きます。1 セクションの全ての問題が並び、局面・正解・文章をその場で直せます。

- **確認**: 盤で実際に指すと、正誤が表示されます。`▶` で正解の手順を再生します。
- **配置を編集**: 駒を選んで移動先を押します。盤の下の駒箱から駒を足せます。右クリックで駒を消せます。
- **正解の変更**: 不正解と判定された手は、その場で正解に登録できます。
- **指し手の入力**: `2423NG` や `0052KI` のような CSA 形式で入力します (手番の符号は不要)。空白で区切ると、複数の正解を登録できます。ファイルには USI 形式で保存します。
- **SFEN**: コピー・貼り付けのボタンがあります。`position startpos moves ...` の形も貼り付けられます。
- **詰みを調べる**: 1 手で詰む手と、ほかの手から始まる 3 手詰を探します。余分な詰みは赤で表示します。
- **保存**: 保存ボタンか Ctrl+S (⌘S) で `public/quizzes/` の JSON ファイルに書き込みます。

`npm run validate` と同じ検証が、編集中も常に行われます。公開するには、保存した後に `npm run build` を実行し、`docs/` も一緒にコミットしてください。

## Deployment

`npm run build` で、GitHub Pages で公開できるファイル一式が `docs/` に出力されます。
`docs/` はビルドのたびに全て作り直されるため、直接編集しないでください。

公開するには、ビルドした `docs/` をコミットし、GitHub の Settings > Pages で「Deploy from a branch」を選んで、ブランチとフォルダー `/docs` を指定します。

## Licenses

`public/shogihome/` 配下の画像 (駒・盤・駒台) は [ShogiHome](https://github.com/sunfish-shogi/shogihome) からコピーしたものです ([MIT License](public/shogihome/LICENSE.txt))。
