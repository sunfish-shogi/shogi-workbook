# ShogiWorkbook

An interactive app for learning shogi, from basic rules to essential tactics.

## Development

```bash
npm install
npm run dev
```

## Deployment

`npm run build` で、GitHub Pages で公開できるファイル一式が `docs/` に出力されます。
`docs/` はビルドのたびに全て作り直されるため、直接編集しないでください。

公開するには、ビルドした `docs/` をコミットし、GitHub の Settings > Pages で「Deploy from a branch」を選んで、ブランチとフォルダー `/docs` を指定します。

## Licenses

`public/shogihome/` 配下の画像 (駒・盤・駒台) は [ShogiHome](https://github.com/sunfish-shogi/shogihome) からコピーしたものです ([MIT License](public/shogihome/LICENSE.txt))。
