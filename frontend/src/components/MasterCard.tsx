import type { Master } from "../types";

interface MasterCardProps {
  master: Master;
}

export function MasterCard({ master }: MasterCardProps) {
  return (
    <article className="master-item">
      <b>{master.name}</b>
      <span>{master.specialization}</span>
    </article>
  );
}
