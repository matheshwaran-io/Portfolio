export function SectionHead({ id, title, children }: { id: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="section-head">
      <h2 id={`${id}-title`} className="display focus-in">
        {title}
      </h2>
      {children && <p className="section-lead">{children}</p>}
    </div>
  );
}
