const sharp = require("sharp");

const src = "assets/images/cartman.jpg";
const out = "assets/images/";

const circle = (size) =>
  Buffer.from(
    `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}"/></svg>`,
  );

const round = (size) =>
  sharp(src)
    .resize(size, size, { fit: "cover" })
    .composite([{ input: circle(size), blend: "dest-in" }])
    .png()
    .toBuffer();

(async () => {
  // main icon (square)
  await sharp(src)
    .resize(1024, 1024, { fit: "cover" })
    .png()
    .toFile(out + "icon.png");

  // android foreground: round logo at ~62%, centered on transparent canvas
  await sharp({
    create: {
      width: 1024,
      height: 1024,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: await round(635), gravity: "center" }])
    .png()
    .toFile(out + "android-icon-foreground.png");

  // splash
  await sharp(await round(1024)).toFile(out + "splash-icon.png");

  console.log("Done");
})();
