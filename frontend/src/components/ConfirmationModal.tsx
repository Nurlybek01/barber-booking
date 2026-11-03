import type { ReactNode } from "react";

interface ConfirmationModalProps {
  open: boolean;
  children: ReactNode;
  onClose: () => void;
}

export function ConfirmationModal({ open, children, onClose }: ConfirmationModalProps) {
  if (!open) return null;
  return <div role="dialog" aria-modal="true" className="card">{children}<button className="button" onClick={onClose}>Закрыть</button></div>;
}
