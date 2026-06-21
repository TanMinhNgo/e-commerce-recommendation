const hexToRgb = (hex) => {
  const value = hex.replace("#", "");
  return {
    r: Number.parseInt(value.slice(0, 2), 16) / 255,
    g: Number.parseInt(value.slice(2, 4), 16) / 255,
    b: Number.parseInt(value.slice(4, 6), 16) / 255,
  };
};

const channel = (value) =>
  value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

const luminance = (hex) => {
  const { r, g, b } = hexToRgb(hex);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};

const ratio = (foreground, background) => {
  const light = Math.max(luminance(foreground), luminance(background));
  const dark = Math.min(luminance(foreground), luminance(background));
  return (light + 0.05) / (dark + 0.05);
};

const checks = [
  ["storefront white on night", "#ffffff", "#000000", 4.5],
  ["storefront zinc-300 on night", "#d4d4d8", "#000000", 4.5],
  ["storefront zinc-400 on night", "#a1a1aa", "#000000", 4.5],
  ["transactional black on cream", "#000000", "#fbfbf5", 4.5],
  ["transactional zinc-600 on cream", "#52525b", "#fbfbf5", 4.5],
  ["transactional zinc-500 on white", "#71717a", "#ffffff", 4.5],
  ["black action on aloe", "#000000", "#c1fbd4", 4.5],
  ["black action on pistachio", "#000000", "#d4f9e0", 4.5],
  ["white text on surface dark", "#ffffff", "#1e2c31", 4.5],
  ["night link cool on night", "#9dabad", "#000000", 4.5],
];

const failures = checks
  .map(([name, foreground, background, minimum]) => ({
    background,
    foreground,
    minimum,
    name,
    ratio: ratio(foreground, background),
  }))
  .filter((check) => check.ratio < check.minimum);

if (failures.length > 0) {
  console.error("WCAG contrast audit failed:");
  console.error(
    failures
      .map(
        (check) =>
          `${check.name}: ${check.ratio.toFixed(2)} (${check.foreground} on ${check.background})`,
      )
      .join("\n"),
  );
  process.exitCode = 1;
} else {
  console.log(`WCAG contrast audit passed for ${checks.length} token pairs.`);
}
