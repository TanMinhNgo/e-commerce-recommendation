interface ImageTransform {
  width: number;
  quality: number;
  format?: "auto";
}

export const buildIKUrl = (
  url: string | null | undefined,
  transform: ImageTransform,
): string | undefined => {
  if (!url) {
    return undefined;
  }

  const separator = url.includes("?") ? "&" : "?";
  const format = transform.format ? `,f-${transform.format}` : "";
  return `${url}${separator}tr=w-${String(transform.width)},q-${String(transform.quality)}${format}`;
};
