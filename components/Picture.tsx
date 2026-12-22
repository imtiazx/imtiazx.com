interface Props {
  src: string;
  widths: [number, number];
  width: number;
  height: number;
  alt: string;
  sizes?: string;
}

/** Images are resized ahead of time (see README), so no image server is needed. */
export function Picture({ src, widths, width, height, alt, sizes = "(min-width: 1100px) 1040px, 92vw" }: Props) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${src}-${widths[1]}.webp`}
      srcSet={widths.map((w) => `${src}-${w}.webp ${w}w`).join(", ")}
      sizes={sizes}
      width={width}
      height={height}
      alt={alt}
      loading="lazy"
      decoding="async"
    />
  );
}
