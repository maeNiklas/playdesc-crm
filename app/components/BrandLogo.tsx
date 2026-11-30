/** playdesc-logotypen (mörk i ljust läge, vit i mörkt läge) med CRM-etikett. */
export function BrandLogo({ height = 28 }: { height?: number }) {
  const width = Math.round((height * 218) / 60);
  return (
    <span className="brand">
      <span className="brand-logo" style={{ height, width }}>
        <img src="/brand/playdesc-logo.svg" alt="playdesc" width={width} height={height} className="brand-light" />
        <img src="/brand/playdesc-logo-white.svg" alt="" aria-hidden="true" width={width} height={height} className="brand-dark" />
      </span>
      <span className="brand-tag">CRM</span>
    </span>
  );
}
