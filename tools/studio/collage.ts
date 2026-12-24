import sharp from "sharp";

const SIZE = 224; // px, like the pictures of the streets
const LEAN = 34; // px from the top to the bottom of a cut
const GAP = 7; // px of icing between two parts

/** Puts slanted parts of several pictures side by side, the middle of each one in the middle of its part. */
export async function collage(files: readonly string[], target: string): Promise<void> {
  const width = SIZE / files.length;
  const parts = await Promise.all(
    files.map(async (file, i) => {
      const picture = await sharp(file).resize(SIZE, SIZE).png().toBuffer();
      const left = i === 0 ? -SIZE : i * width + GAP / 2;
      const right = i === files.length - 1 ? SIZE * 2 : (i + 1) * width - GAP / 2;
      const corners = [[left + LEAN / 2, 0], [right + LEAN / 2, 0], [right - LEAN / 2, SIZE], [left - LEAN / 2, SIZE]];
      return `<clipPath id="part${i}"><polygon points="${corners.map((corner) => corner.join()).join(" ")}"/></clipPath>
        <image clip-path="url(#part${i})" x="${(i + 0.5) * width - SIZE / 2}" width="${SIZE}" height="${SIZE}" href="data:image/png;base64,${picture.toString("base64")}"/>`;
    }),
  );
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}"><rect width="100%" height="100%" fill="#e34a86"/>${parts.join("")}</svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 82 }).toFile(target);
}
