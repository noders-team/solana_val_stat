import path from "node:path";
import sharp from "sharp";

const directory = path.join(process.cwd(), "public", "pools");
const logos = [
  ["blazestake.png", "blazestake-small.webp", 192, 192],
  ["dynosol.png", "dynosol-small.webp", 192, 192],
  ["firedancer.png", "firedancer-small.webp", 260, 80],
  ["jagpool.webp", "jagpool-small.webp", 192, 192],
  ["jito.png", "jito-small.webp", 192, 192],
  ["shinobi.png", "shinobi-small.webp", 192, 192],
  ["stke.png", "stke-small.webp", 192, 192],
];

for (const [source, output, width, height] of logos) {
  await sharp(path.join(directory, source))
    .resize(width, height, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80, effort: 6 })
    .toFile(path.join(directory, output));
  console.log(`${source} → ${output}`);
}
