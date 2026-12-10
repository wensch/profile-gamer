import { MARK_BOX, markInner } from "@/lib/brand";

/** Símbolo do Profile Gamer (o mesmo do favicon), sem o fundo. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${MARK_BOX} ${MARK_BOX}`}
      shapeRendering="crispEdges"
      className={className}
      aria-hidden
      dangerouslySetInnerHTML={{ __html: markInner() }}
    />
  );
}
