import { sections, type SectionId } from "@/lib/content";

export function SectionHead({ id, children }: { id: SectionId; children?: React.ReactNode }) {
  return (
    <div className="section-head">
      <h2 id={`${id}-title`} className="display focus-in">
        {sections.find((section) => section.id === id)!.title}
      </h2>
      {children && <p className="section-lead">{children}</p>}
    </div>
  );
}
