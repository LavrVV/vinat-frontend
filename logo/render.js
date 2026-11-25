const fs = require('fs');
const path = require('path');

let Resvg;
try {
  ({ Resvg } = require('@resvg/resvg-js'));
} catch (err) {
  console.error('Не найден пакет @resvg/resvg-js.');
  console.error('Установите его:  npm install');
  process.exit(1);
}

const dir = __dirname;
const outDir = path.join(dir, 'preview');
const width = Number(process.argv[2]) || 2400;

fs.mkdirSync(outDir, { recursive: true });

const files = fs.readdirSync(dir).filter((f) => f.endsWith('.svg'));
if (!files.length) {
  console.error('В папке нет .svg файлов.');
  process.exit(1);
}

for (const file of files) {
  const svg = fs.readFileSync(path.join(dir, file), 'utf8');
  const png = new Resvg(svg, {
    fitTo: { mode: 'width', value: width },
    font: { loadSystemFonts: true },
  })
    .render()
    .asPng();
  const target = path.join(outDir, file.replace(/\.svg$/, '.png'));
  fs.writeFileSync(target, png);
  console.log('rendered %s -> preview/%s', file, path.basename(target));
}