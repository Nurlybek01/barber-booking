import type { Service } from "../types";

interface ServiceCardProps {
  service: Service;
}

export function ServiceCard({ service }: ServiceCardProps) {
  return (
    <article className="service-item">
      <div>
        <b>{service.name}</b>
        <small>{service.duration}</small>
      </div>
      <strong>{service.price.toLocaleString("ru-RU")} ₸</strong>
    </article>
  );
}
