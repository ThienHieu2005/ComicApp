export function Brand({ light = false }: { light?: boolean }) {
  return (
    <div className={`brand ${light ? 'brand-light' : ''}`}>
      <span className="brand-symbol">
        <img className="brand-app-icon" src="/comicapp-icon.png" alt="" aria-hidden="true" />
      </span>
      <span className="brand-name">
        ComicApp<span className="brand-caption">ADMIN STUDIO</span>
      </span>
    </div>
  );
}
