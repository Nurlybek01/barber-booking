import type { FormEvent, ReactNode } from "react";

interface BookingFormProps {
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
}

export function BookingForm({ onSubmit, children }: BookingFormProps) {
  return <form className="form-grid" onSubmit={onSubmit}>{children}</form>;
}
