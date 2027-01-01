# Fiksdal/Rekdal ballklubb

[frbk.org](https://frbk.org) er bygd med Astro og Sanity. Når sola går ned i Fiksdal, tenner vi flaumlysa på framsida.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/images/framside-kveld.webp">
  <img src=".github/images/framside-dag.webp" width="1440" alt="Fotballbana ved fjorden i Fiksdal og invitasjonen «Blir du med på trening?»">
</picture>

## Køyr lokalt

Bruk Node.js 24 (minst 24.24.0). Publisering frå lokalt Studio endrar òg frbk.org.

```sh
cp -n .env.example .env
npm ci
npm run dev
```

## Lisens

[MIT-lisensen](LICENSE) gjeld koden. Tekst, bilete og klubbmerke er ikkje omfatta. [Archivo](public/fonts/Archivo-OFL.txt), [Anton](public/fonts/Anton-OFL.txt) og [SunCalc](public/licenses/suncalc.txt) har eigne lisensar.
