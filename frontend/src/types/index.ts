export interface Service {
  id: number;
  name: string;
  duration: string;
  price: number;
  hall: "Мужской зал" | "Женский зал";
}

export interface Master {
  id: number;
  name: string;
  position: string;
  specialization: string;
}

export interface Client {
  id: number;
  name: string;
  phone: string;
}

export interface Booking {
  id: number;
  code: string;
  client: string;
  phone: string;
  service: string;
  master: string;
  date: string;
  time: string;
  endTime: string;
  status: string;
}

export interface WorkSchedule {
  id: number;
  day: string;
  start: string;
  end: string;
  breakStart: string;
  breakEnd: string;
  isDayOff: boolean;
}

export interface ClosedPeriod {
  id: number;
  date: string;
  start: string;
  end: string;
}

export interface Staff {
  id: number;
  name: string;
  role: string;
  phone?: string;
}
