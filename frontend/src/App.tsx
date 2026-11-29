import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import {
  createMaster,
  createService,
  deleteMaster,
  deleteService,
  getMasters,
  getServices,
  updateMaster,
  updateService,
} from "./api/catalog";
import {
  addClosedPeriod,
  getClosedPeriods,
  removeClosedPeriod,
  getWorkSchedule,
  saveWorkSchedule,
} from "./api/schedule";
import {
  cancelClientBooking,
  cancelStaffBooking,
  createBooking,
  createStaffBooking,
  getSlots,
  getStaffBookings,
  lookupBooking,
  updateStaffBooking,
} from "./api/bookings";
import { ApiError } from "./api/client";

type Hall = "Мужской зал" | "Женский зал";
type Service = { id: number; name: string; duration: string; price: number; hall: Hall };
type Master = { id: number; name: string; position: string; specialization: string };
const bookingCode = "BK-XXXXXX";
type Booking = {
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
};
type WorkDay = { day: string; start: string; end: string; breakStart: string; breakEnd: string; isDayOff: boolean };
type ClosedPeriod = { id: number; date: string; start: string; end: string };

function formatPrice(price: number): string {
  return `${price.toLocaleString("ru-RU")} ₸`;
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

function isCancelledBooking(status: string): boolean {
  return ["cancelled", "canceled", "отменена", "отменено", "отменен"].includes(
    status.trim().toLocaleLowerCase("ru-RU").replace(/ё/g, "е"),
  );
}

const initialWorkDays: WorkDay[] = [
  { day: "Понедельник", start: "10:00", end: "15:00", breakStart: "13:20", breakEnd: "14:00", isDayOff: false },
  { day: "Вторник", start: "", end: "", breakStart: "", breakEnd: "", isDayOff: true },
  { day: "Среда", start: "10:00", end: "18:00", breakStart: "13:20", breakEnd: "14:00", isDayOff: false },
  { day: "Четверг", start: "10:00", end: "18:00", breakStart: "13:20", breakEnd: "14:00", isDayOff: false },
  { day: "Пятница", start: "10:00", end: "18:00", breakStart: "13:20", breakEnd: "14:00", isDayOff: false },
  { day: "Суббота", start: "10:00", end: "18:00", breakStart: "13:20", breakEnd: "14:00", isDayOff: false },
  { day: "Воскресенье", start: "10:00", end: "18:00", breakStart: "13:20", breakEnd: "14:00", isDayOff: false },
];
function getBookingDates(): { day: string; value: string }[] {
  const today = new Date();
  return Array.from({ length: 22 }, (_, offset) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset, 12);
    const day = new Intl.DateTimeFormat("ru-RU", { weekday: "long" }).format(date);
    const value = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, "0"),
      String(date.getDate()).padStart(2, "0"),
    ].join("-");
    return { day: day[0].toLocaleUpperCase("ru-RU") + day.slice(1), value };
  });
}
const adminLinks = [
  { to: "/admin/dashboard", label: "Расписание" },
  { to: "/admin/bookings", label: "Записи" },
  { to: "/admin/services", label: "Услуги" },
  { to: "/admin/masters", label: "Мастера" },
  { to: "/admin/schedule", label: "График работы" },
];

function Header() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/admin");
  function logout() {
    localStorage.removeItem("staff_token");
  }
  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link className="brand" to="/">Стиль</Link>
        <nav className="public-nav">
          <NavLink to="/" end>Главная</NavLink>
          <NavLink to="/booking">Онлайн – запись</NavLink>
          <NavLink to="/my-bookings">Мои записи</NavLink>
        </nav>
        <Link className="button button-small" to={isAdmin ? "/" : "/login"} onClick={isAdmin ? logout : undefined}>{isAdmin ? "Выйти" : "Вход сотрудника"}</Link>
      </div>
    </header>
  );
}

function Footer() {
  return <footer className="footer"><span>Стиль</span><span>Пн 10:00–15:00 · Вт выходной · Ср–Вс 10:00–18:00 · Обед 13:20–14:00</span></footer>;
}

function Home({ services, masters }: { services: Service[]; masters: Master[] }) {
  return (
    <main className="container home">
      <section className="home-card">
        <div className="eyebrow">ПАРИКМАХЕРСКАЯ · ПАВЛОДАР</div>
        <h1>Стиль</h1>
        <p>Мужские и женские стрижки по предварительной записи</p>
        <div className="home-actions"><Link className="button" to="/booking">Записаться</Link><Link className="button button-outline" to="/my-bookings">Мои записи</Link></div>
      </section>
      <section className="card home-services">
        <div className="section-title"><div><div className="eyebrow">УСЛУГИ</div><h2>Услуги и цены</h2></div><Link to="/booking">Все услуги →</Link></div>
        {(["Мужской зал", "Женский зал"] as const).map((hall) => <div className="service-list" key={hall}><h3 className="service-hall-title">{hall === "Мужской зал" ? "Мужские услуги" : "Женские услуги"}</h3>{services.filter((service) => service.hall === hall).map((service) => <div className="service-item" key={service.id}><div><b>{service.name}</b><small>{service.duration}</small></div><strong>{service.price ? formatPrice(service.price) : "XXXX ₸"}</strong></div>)}</div>)}
      </section>
      <section className="card home-services">
        <div className="eyebrow">НАШИ МАСТЕРА</div>
        <h2>Наши мастера</h2>
        <div className="master-list">
          {masters.map((master) => <div className="master-item" key={master.id}><b>{master.name}</b><span>{master.specialization}</span></div>)}
        </div>
      </section>
    </main>
  );
}

function BookingPage({ services, masters, onCreate }: { services: Service[]; masters: Master[]; onCreate: (booking: Booking) => void }) {
  const navigate = useNavigate();
  const [serviceId, setServiceId] = useState("");
  const [masterId, setMasterId] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [availableTimes, setAvailableTimes] = useState<string[]>([]);
  const bookingDates = getBookingDates();
  const hasMissingFields = !serviceId || !masterId || !date || !time || !name.trim() || !phone.trim();
  const showRequiredError = error === "required" && hasMissingFields;
  useEffect(() => {
    setAvailableTimes([]);
    setTime("");
    if (serviceId && masterId && date) {
      void getSlots(Number(masterId), Number(serviceId), date)
        .then((result) => setAvailableTimes(result.slots.map((slot) => slot.slice(11, 16))))
        .catch(() => setAvailableTimes([]));
    }
  }, [serviceId, masterId, date]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const service = services.find((item) => item.id === Number(serviceId));
    const master = masters.find((item) => item.id === Number(masterId));
    if (!service || !master || !date || !time || !name.trim() || !phone.trim()) {
      setError("Заполните обязательные поля");
      return;
    }
    try {
      const created = await createBooking({
        master_id: Number(masterId),
        service_id: Number(serviceId),
        client_name: name.trim(),
        phone: phone.trim(),
        starts_at: `${date}T${time}:00`,
      });
      const raw = created as unknown as Record<string, unknown>;
      const startsAt = String(raw.starts_at);
      const endsAt = String(raw.ends_at);
      const booking: Booking = {
        id: Number(raw.id),
        code: String(raw.code),
        client: name.trim(),
        phone: phone.trim(),
        service: service.name,
        master: master.name,
        date: startsAt.slice(0, 10),
        time: startsAt.slice(11, 16),
        endTime: endsAt.slice(11, 16),
        status: "Подтверждена",
      };
      onCreate(booking);
      navigate("/booking/success", { state: { booking } });
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.status === 409) {
        setError("occupied");
      } else {
        setError("request-failed");
      }
    }
  }

  const errorMessage = error === "required"
    ? "Заполните обязательные поля"
    : error === "occupied"
      ? "Это время уже занято. Пожалуйста, выберите другой свободный слот."
      : error === "request-failed"
        ? "Не удалось создать запись. Попробуйте ещё раз."
        : "";

  return (
    <main className="container narrow">
      <PageHeading eyebrow="ОНЛАЙН-ЗАПИСЬ" title="Записаться" subtitle="Выберите параметры записи." />
      <form className="card form-card" onSubmit={submit}>
        <label className={showRequiredError && !serviceId ? "field-invalid" : ""}>Услуга<select aria-invalid={showRequiredError && !serviceId} value={serviceId} onChange={(event) => { setServiceId(event.target.value); setTime(""); setError(""); }}><option value="">Выберите услугу</option>{(["Мужской зал", "Женский зал"] as const).map((hall) => <optgroup label={hall} key={hall}>{services.filter((service) => service.hall === hall).map((service) => <option key={service.id} value={service.id}>{service.name} — {service.price ? formatPrice(service.price) : "XXXX ₸"}</option>)}</optgroup>)}</select></label>
        <label className={showRequiredError && !masterId ? "field-invalid" : ""}>Мастер<select aria-invalid={showRequiredError && !masterId} value={masterId} onChange={(event) => { setMasterId(event.target.value); setTime(""); setError(""); }}><option value="">Выберите мастера</option>{masters.map((master) => <option key={master.id} value={master.id}>{master.name}</option>)}</select></label>
        <label className={showRequiredError && !date ? "field-invalid" : ""}>Дата<select aria-invalid={showRequiredError && !date} value={date} onChange={(event) => { setDate(event.target.value); setTime(""); setError(""); }}><option value="">Выберите дату</option>{bookingDates.map((item) => <option key={item.value} value={item.value}>{item.day}, {formatDate(item.value)}</option>)}</select></label>
        <label className={showRequiredError && !time ? "field-invalid" : ""}>Время<select aria-invalid={showRequiredError && !time} value={time} onChange={(event) => { setTime(event.target.value); setError(""); }} disabled={!date}><option value="">Выберите время</option>{availableTimes.map((item) => <option key={item}>{item}</option>)}</select></label>
        {serviceId && masterId && date && availableTimes.length === 0 && <p className="form-message" role="status">Нет свободного времени на выбранную дату.</p>}
        <label className={showRequiredError && !name.trim() ? "field-invalid" : ""}>Имя<input aria-invalid={showRequiredError && !name.trim()} value={name} onChange={(event) => { setName(event.target.value); setError(""); }} placeholder="Имя Клиента" /></label>
        <label className={showRequiredError && !phone.trim() ? "field-invalid" : ""}>Телефон<input aria-invalid={showRequiredError && !phone.trim()} type="tel" value={phone} onChange={(event) => { setPhone(event.target.value); setError(""); }} placeholder="+7 XXX XXX XX XX" /></label>
        <p className={`form-message ${errorMessage ? "admin-add-error" : ""}`} role={errorMessage ? "alert" : undefined}>{errorMessage || "Заполните все поля, чтобы записаться"}</p>
        <button className="button form-submit" type="submit">Записаться</button>
      </form>
    </main>
  );
}

function getAvailableTimes(day: string, duration: number): string[] {
  const closingHour = day === "Понедельник" ? 15 : 18;
  const openingMinutes = 10 * 60;
  const closingMinutes = closingHour * 60;
  const lunchStart = 13 * 60 + 20;
  const lunchEnd = 14 * 60;
  const slots: string[] = [];

  for (let start = openingMinutes; start + duration <= closingMinutes; start += 30) {
    const end = start + duration;
    if (start < lunchEnd && end > lunchStart) continue;
    slots.push(`${String(Math.floor(start / 60)).padStart(2, "0")}:${String(start % 60).padStart(2, "0")}`);
  }
  return slots;
}

function addMinutesToTime(time: string, minutes: number): string {
  const [hours, mins] = time.split(":").map(Number);
  const totalMinutes = hours * 60 + mins + minutes;
  return `${String(Math.floor(totalMinutes / 60)).padStart(2, "0")}:${String(totalMinutes % 60).padStart(2, "0")}`;
}

function formatDate(date: string): string {
  return new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" }).format(new Date(`${date}T12:00:00`));
}

function PageHeading({ eyebrow, title, subtitle }: { eyebrow: string; title: string; subtitle?: string }) {
  return <div className="page-heading"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>;
}

function BookingSuccess() {
  const location = useLocation();
  const booking = (location.state as { booking?: Booking } | null)?.booking;

  if (!booking) {
    return <main className="container narrow"><section className="card success-card"><h1>Запись не найдена</h1><Link className="button" to="/booking">Перейти к записи</Link></section></main>;
  }

  return <main className="container narrow"><section className="card success-card"><span className="success-icon">✓</span><div className="eyebrow">ГОТОВО</div><h1>Запись создана</h1><div className="booking-detail-grid success-details"><Detail label="Услуга" value={booking.service} /><Detail label="Мастер" value={booking.master} /><Detail label="Дата" value={formatDate(booking.date)} /><Detail label="Время" value={booking.time} /></div><p>Код записи</p><strong className="booking-code">{booking.code}</strong><p className="success-note">Сохраните код: он понадобится для поиска и отмены записи</p><div className="success-actions"><Link className="button" to="/my-bookings">Мои записи</Link><Link className="button button-outline" to="/">На главную</Link></div></section></main>;
}

function MyBookings({ onCancel }: { onCancel: (booking: Booking) => Promise<void> }) {
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [found, setFound] = useState<Booking | null>(null);
  const [pendingCancellation, setPendingCancellation] = useState<Booking | null>(null);
  const [cancelledMessage, setCancelledMessage] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [cancellationError, setCancellationError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSearching(true);
    setFound(null);
    setPendingCancellation(null);
    setCancelledMessage(false);
    setSearchError("");
    try {
      const result = await lookupBooking(code.trim(), phone);
      setFound({
        id: result.id,
        code: result.code,
        client: result.client_name,
        phone: result.phone,
        service: result.service_name,
        master: result.master_name,
        date: result.starts_at.slice(0, 10),
        time: result.starts_at.slice(11, 16),
        endTime: result.ends_at.slice(11, 16),
        status: isCancelledBooking(result.status) ? "Отменена" : "Подтверждена",
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        setSearchError("Запись не найдена. Проверьте номер телефона и код записи.");
      } else {
        setSearchError("Не удалось найти запись. Попробуйте ещё раз.");
      }
    } finally {
      setIsSearching(false);
    }
  }

  async function confirmCancellation() {
    if (!pendingCancellation) return;
    setIsCancelling(true);
    setCancellationError("");
    try {
      await onCancel(pendingCancellation);
      setFound({ ...pendingCancellation, status: "Отменена" });
      setPendingCancellation(null);
      setCancelledMessage(true);
    } catch (error) {
      setCancellationError(
        error instanceof ApiError && error.status === 409
          ? "Эта запись уже отменена."
          : "Не удалось отменить запись. Попробуйте ещё раз.",
      );
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <main className="container narrow">
      <PageHeading eyebrow="МОИ ЗАПИСИ" title="Найти запись" subtitle="Введите номер телефона и код, полученный после оформления записи." />
      <form className="card search-form" onSubmit={search}><label>Телефон<input type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+7 XXX XXX XX XX" required /></label><label>Код записи<input value={code} onChange={(event) => setCode(event.target.value)} placeholder="BK-XXXXXXXX" required /></label><button className="button" type="submit" disabled={isSearching}>{isSearching ? "Ищем..." : "Найти"}</button></form>
      {searchError && <div className="card empty-message" role="alert">{searchError}</div>}
      {found && <article className="card found-booking"><div className="section-title"><h2>Запись {found.code}</h2><span className={`status ${isCancelledBooking(found.status) ? "cancelled" : ""}`}>{found.status}</span></div><div className="booking-detail-grid"><Detail label="Клиент" value={found.client} /><Detail label="Услуга" value={found.service} /><Detail label="Мастер" value={found.master} /><Detail label="Дата и время" value={`${formatDate(found.date)}, ${found.time}`} /></div>{cancelledMessage && <p className="cancelled-message" role="status">Запись отменена</p>}{!isCancelledBooking(found.status) && <button className="button button-danger" onClick={() => { setPendingCancellation(found); setCancellationError(""); }}>Отменить запись</button>}</article>}
      {pendingCancellation && <div className="dialog-backdrop"><section className="card cancel-dialog" role="dialog" aria-modal="true" aria-labelledby="cancel-dialog-title"><h2 id="cancel-dialog-title">Отменить запись?</h2><div className="booking-detail-grid"><Detail label="Услуга" value={pendingCancellation.service} /><Detail label="Мастер" value={pendingCancellation.master} /><Detail label="Дата" value={formatDate(pendingCancellation.date)} /><Detail label="Время" value={pendingCancellation.time} /></div>{cancellationError && <p className="form-message admin-add-error" role="alert">{cancellationError}</p>}<div className="dialog-actions"><button className="button button-outline" type="button" onClick={() => setPendingCancellation(null)} disabled={isCancelling}>Вернуться</button><button className="button" type="button" onClick={() => void confirmCancellation()} disabled={isCancelling}>{isCancelling ? "Отменяем..." : "Да, отменить"}</button></div></section></div>}
    </main>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div><small>{label}</small><b>{value}</b></div>;
}

function Login() {
  const navigate = useNavigate();
  const [login, setLogin] = useState("gulnur");
  const [password, setPassword] = useState("qwerty");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const response = await fetch("http://localhost:8000/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: login, password }),
      });
      if (!response.ok) {
        setError("Неверный логин или пароль");
        return;
      }
      const data = await response.json() as { access_token: string };
      localStorage.setItem("staff_token", data.access_token);
      navigate("/admin/dashboard");
    } catch {
      setError("Сервер авторизации недоступен");
    }
  }
  return <main className="container narrow"><PageHeading eyebrow="ПАНЕЛЬ СОТРУДНИКА" title="Вход" subtitle="Авторизация сотрудника" /><form className="card form-card" onSubmit={submit}><label>Логин<input value={login} onChange={(event) => setLogin(event.target.value)} placeholder="Логин" /></label><label>Пароль<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Пароль" /></label>{error && <p className="form-message admin-add-error" role="alert">{error}</p>}<button className="button form-submit">Войти</button><p className="demo-hint">Демо-данные (информация показывается для демо): логин <b>gulnur</b>, пароль <b>qwerty</b>.</p></form></main>;
}

function AdminLayout({ title, children }: { title: string; children: React.ReactNode }) {
  if (!localStorage.getItem("staff_token")) {
    return <Navigate to="/login" replace />;
  }
  return <main className="container admin-page"><PageHeading eyebrow="ПАНЕЛЬ СОТРУДНИКА" title={title} /><nav className="admin-nav">{adminLinks.map((link) => <NavLink key={link.to} to={link.to}>{link.label}</NavLink>)}</nav>{children}</main>;
}

function AdminDashboard({ bookings }: { bookings: Booking[] }) {
  const [selectedDate, setSelectedDate] = useState("2026-10-05");
  const visibleBookings = bookings
    .filter((booking) => booking.date === selectedDate)
    .sort((first, second) => first.date.localeCompare(second.date) || first.time.localeCompare(second.time));

  return (
    <AdminLayout title="Расписание">
      <div className="schedule-controls">
        <label className="schedule-date">Дата<input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} /></label>
      </div>
      {visibleBookings.length > 0
        ? <div className="card table-card"><DataTable headers={["Дата", "Мастер", "Клиент", "Услуга", "Начало", "Окончание", "Статус"]}>{visibleBookings.map((booking) => <tr key={booking.id}><td>{formatDate(booking.date)}</td><td>{booking.master}</td><td>{booking.client}</td><td>{booking.service}</td><td>{booking.time}</td><td>{booking.endTime}</td><td><span className={`status ${booking.status === "Отменена" ? "cancelled" : ""}`}>{booking.status}</span></td></tr>)}</DataTable></div>
        : <div className="card schedule-empty">На выбранную дату записей нет</div>}
    </AdminLayout>
  );
}

function AdminBookings({ bookings, services, masters, onAdd, onEdit, onCancel, onReschedule }: {
  bookings: Booking[];
  services: Service[];
  masters: Master[];
  onAdd: (booking: Booking) => void;
  onEdit: (booking: Booking) => void;
  onCancel: (id: number) => Promise<void>;
  onReschedule: (id: number, startsAt: string) => Promise<void>;
}) {
  const [phone, setPhone] = useState("");
  const [searchPhone, setSearchPhone] = useState("");
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [clientName, setClientName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [masterId, setMasterId] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [formError, setFormError] = useState<"required" | "occupied" | "">("");
  const [addedMessage, setAddedMessage] = useState(false);
  const [reschedulingBooking, setReschedulingBooking] = useState<Booking | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");
  const [rescheduleError, setRescheduleError] = useState("");
  const [isRescheduling, setIsRescheduling] = useState(false);
  const [cancellationTarget, setCancellationTarget] = useState<Booking | null>(null);
  const [cancellationError, setCancellationError] = useState("");
  const [isCancelling, setIsCancelling] = useState(false);
  const bookingDates = getBookingDates();
  const filteredBookings = bookings.filter((booking) => normalizePhone(booking.phone).includes(searchPhone));
  const selectedService = services.find((service) => service.id === Number(serviceId));
  const selectedMaster = masters.find((master) => master.id === Number(masterId));
  const selectedDate = bookingDates.find((item) => item.value === date);
  const duration = selectedService ? Number.parseInt(selectedService.duration, 10) : 0;
  const availableTimes = selectedDate && selectedMaster && duration
    ? getAvailableTimes(selectedDate.day, duration).filter((slot) => !hasBookingConflict(bookings, selectedMaster.name, date, slot, duration))
    : [];

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearchPhone(normalizePhone(phone));
    setAddedMessage(false);
  }

  function resetSearch() {
    setPhone("");
    setSearchPhone("");
  }

  function openAddForm() {
    setIsAddFormOpen(true);
    setAddedMessage(false);
    setFormError("");
  }

  function closeAddForm() {
    setIsAddFormOpen(false);
    setFormError("");
  }

  function startRescheduling(booking: Booking) {
    setReschedulingBooking(booking);
    setRescheduleDate(booking.date);
    setRescheduleTime(booking.time);
    setRescheduleError("");
  }

  async function saveRescheduledBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!reschedulingBooking || !rescheduleDate || !rescheduleTime) {
      setRescheduleError("Выберите дату и время.");
      return;
    }

    setIsRescheduling(true);
    setRescheduleError("");
    try {
      await onReschedule(
        reschedulingBooking.id,
        `${rescheduleDate}T${rescheduleTime}:00`,
      );
      setReschedulingBooking(null);
    } catch (error) {
      setRescheduleError(
        error instanceof ApiError && error.status === 409
          ? "Это время занято. Запись осталась на прежнем месте — выберите другой свободный интервал."
          : "Не удалось перенести запись. Попробуйте ещё раз.",
      );
    } finally {
      setIsRescheduling(false);
    }
  }

  async function confirmCancellation() {
    if (!cancellationTarget) return;
    setIsCancelling(true);
    setCancellationError("");
    try {
      await onCancel(cancellationTarget.id);
      setCancellationTarget(null);
    } catch {
      setCancellationError("Не удалось отменить запись. Попробуйте ещё раз.");
    } finally {
      setIsCancelling(false);
    }
  }

  function saveBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!clientName.trim() || !newPhone.trim() || !selectedService || !selectedMaster || !selectedDate || !time) {
      setFormError("required");
      return;
    }
    if (hasBookingConflict(bookings, selectedMaster.name, date, time, duration)) {
      setFormError("occupied");
      return;
    }

    onAdd({
      id: Date.now(),
      code: bookingCode,
      client: clientName.trim(),
      phone: newPhone.trim(),
      service: selectedService.name,
      master: selectedMaster.name,
      date,
      time,
      endTime: addMinutesToTime(time, duration),
      status: "Подтверждена",
    });
    setIsAddFormOpen(false);
    setClientName("");
    setNewPhone("");
    setServiceId("");
    setMasterId("");
    setDate("");
    setTime("");
    setFormError("");
    setPhone("");
    setSearchPhone("");
    setAddedMessage(true);
  }

  return (
    <AdminLayout title="Управление записями">
      <div className="booking-toolbar">
        <form className="booking-search" onSubmit={search}>
          <label htmlFor="booking-phone">Номер телефона</label>
          <input id="booking-phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+7 XXX XXX XX XX" />
          <button className="button" type="submit">Найти</button>
          <button className="button button-outline" type="button" onClick={resetSearch}>Сбросить</button>
        </form>
        <button className="button add-booking-button" type="button" onClick={openAddForm}>Добавить запись</button>
      </div>
      {addedMessage && <p className="saved-message booking-added-message" role="status">Запись добавлена</p>}
      {reschedulingBooking && <form className="card form-card admin-add-form" onSubmit={saveRescheduledBooking}>
        <h2 className="reschedule-heading">Перенос записи {reschedulingBooking.code}</h2>
        <p className="reschedule-current">Текущее время: {formatDate(reschedulingBooking.date)}, {reschedulingBooking.time}</p>
        <label>Новая дата<input type="date" value={rescheduleDate} onChange={(event) => setRescheduleDate(event.target.value)} required /></label>
        <label>Новое время<input type="time" value={rescheduleTime} onChange={(event) => setRescheduleTime(event.target.value)} required /></label>
        {rescheduleError && <p className="form-message admin-add-error" role="alert">{rescheduleError}</p>}
        <div className="admin-add-actions">
          <button className="button" type="submit" disabled={isRescheduling}>{isRescheduling ? "Сохраняем..." : "Перенести"}</button>
          <button className="button button-outline" type="button" onClick={() => setReschedulingBooking(null)} disabled={isRescheduling}>Отмена</button>
        </div>
      </form>}
      {isAddFormOpen && <form className="card form-card admin-add-form" onSubmit={saveBooking} noValidate>
        <label className={formError === "required" && !clientName.trim() ? "field-invalid" : ""}>Имя клиента<input aria-invalid={formError === "required" && !clientName.trim()} value={clientName} onChange={(event) => { setClientName(event.target.value); setFormError(""); }} /></label>
        <label className={formError === "required" && !newPhone.trim() ? "field-invalid" : ""}>Телефон<input aria-invalid={formError === "required" && !newPhone.trim()} type="tel" value={newPhone} onChange={(event) => { setNewPhone(event.target.value); setFormError(""); }} placeholder="+7 XXX XXX XX XX" /></label>
        <label className={formError === "required" && !serviceId ? "field-invalid" : ""}>Услуга<select aria-invalid={formError === "required" && !serviceId} value={serviceId} onChange={(event) => { setServiceId(event.target.value); setTime(""); setFormError(""); }}><option value="">Выберите услугу</option>{services.map((service) => <option key={service.id} value={service.id}>{service.name}</option>)}</select></label>
        <label className={formError === "required" && !masterId ? "field-invalid" : ""}>Мастер<select aria-invalid={formError === "required" && !masterId} value={masterId} onChange={(event) => { setMasterId(event.target.value); setTime(""); setFormError(""); }}><option value="">Выберите мастера</option>{masters.map((master) => <option key={master.id} value={master.id}>{master.name}</option>)}</select></label>
        <label className={formError === "required" && !date ? "field-invalid" : ""}>Дата<select aria-invalid={formError === "required" && !date} value={date} onChange={(event) => { setDate(event.target.value); setTime(""); setFormError(""); }}><option value="">Выберите дату</option>{bookingDates.map((item) => <option key={item.value} value={item.value}>{item.day}, {formatDate(item.value)}</option>)}</select></label>
        <label className={formError === "required" && !time ? "field-invalid" : ""}>Доступное время<select aria-invalid={formError === "required" && !time} value={time} disabled={!selectedDate || !selectedMaster || !selectedService} onChange={(event) => { setTime(event.target.value); setFormError(""); }}><option value="">Выберите время</option>{availableTimes.map((slot) => <option key={slot} value={slot}>{slot}</option>)}</select></label>
        <p className={`form-message ${formError ? "admin-add-error" : ""}`} role={formError ? "alert" : undefined}>{formError === "required" ? "Заполните обязательные поля" : formError === "occupied" ? "Это время уже занято. Выберите другой интервал" : "Заполните все поля, чтобы добавить запись"}</p>
        <div className="admin-add-actions"><button className="button" type="submit">Сохранить</button><button className="button button-outline" type="button" onClick={closeAddForm}>Отмена</button></div>
      </form>}
      {filteredBookings.length > 0
        ? <div className="card table-card"><DataTable headers={["Клиент", "Телефон", "Мастер", "Услуга", "Дата и время", "Статус", "Действия"]}>{filteredBookings.map((booking) => <tr key={booking.id}><td>{booking.client}</td><td>{booking.phone || "—"}</td><td>{booking.master}</td><td>{booking.service}</td><td>{formatDate(booking.date)}, {booking.time}</td><td><span className={`status ${isCancelledBooking(booking.status) ? "cancelled" : ""}`}>{booking.status}</span></td><td className="actions-cell"><button className="table-action" onClick={() => startRescheduling(booking)} disabled={isCancelledBooking(booking.status)}>Перенести</button><button className="table-action" onClick={() => onEdit(booking)} disabled={isCancelledBooking(booking.status)}>Изменить</button><button className="table-action danger-text" onClick={() => { setCancellationTarget(booking); setCancellationError(""); }} disabled={isCancelledBooking(booking.status)}>Отменить</button></td></tr>)}</DataTable></div>
        : <div className="card schedule-empty">Записи не найдены</div>}
      {cancellationTarget && <div className="dialog-backdrop">
        <section className="card cancel-dialog" role="dialog" aria-modal="true" aria-labelledby="admin-cancel-title">
          <h2 id="admin-cancel-title">Отменить запись?</h2>
          <p>Запись {cancellationTarget.code} будет помечена как отменённая, а её время освободится.</p>
          {cancellationError && <p className="form-message admin-add-error" role="alert">{cancellationError}</p>}
          <div className="dialog-actions">
            <button className="button button-outline" type="button" onClick={() => setCancellationTarget(null)} disabled={isCancelling}>Оставить запись</button>
            <button className="button button-danger" type="button" onClick={() => void confirmCancellation()} disabled={isCancelling}>{isCancelling ? "Отменяем..." : "Да, отменить"}</button>
          </div>
        </section>
      </div>}
    </AdminLayout>
  );
}

function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

function hasBookingConflict(bookings: Booking[], master: string, date: string, time: string, duration: number): boolean {
  const start = timeToMinutes(time);
  const end = start + duration;
  return bookings.some((booking) => {
    if (isCancelledBooking(booking.status) || booking.master !== master || booking.date !== date || !booking.endTime) return false;
    const existingStart = timeToMinutes(booking.time);
    const existingEnd = timeToMinutes(booking.endTime);
    return start < existingEnd && end > existingStart;
  });
}

function AdminServices({ services, onAdd, onEdit, onDelete }: { services: Service[]; onAdd: () => void; onEdit: (service: Service) => void; onDelete: (id: number) => void }) {
  return <AdminLayout title="Управление услугами"><div className="table-actions"><button className="button" onClick={onAdd}>Добавить</button></div><div className="card table-card"><DataTable headers={["Услуга", "Длительность", "Цена", "Действия"]}>{services.map((service) => <tr key={service.id}><td>{service.name}</td><td>{service.duration}</td><td>{service.price ? formatPrice(service.price) : "XXXX ₸"}</td><td className="actions-cell"><button className="table-action" onClick={() => onEdit(service)}>Редактировать</button><button className="table-action danger-text" onClick={() => onDelete(service.id)}>Удалить</button></td></tr>)}</DataTable></div></AdminLayout>;
}

function AdminMasters({ masters, onAdd, onEdit, onDelete }: { masters: Master[]; onAdd: () => void; onEdit: (master: Master) => void; onDelete: (id: number) => void }) {
  return <AdminLayout title="Управление мастерами"><div className="table-actions"><button className="button" onClick={onAdd}>Добавить</button></div><div className="card table-card"><DataTable headers={["Мастер", "Специализация", "Действия"]}>{masters.map((master) => <tr key={master.id}><td>{master.name}</td><td>{master.specialization}</td><td className="actions-cell"><button className="table-action" onClick={() => onEdit(master)}>Редактировать</button><button className="table-action danger-text" onClick={() => onDelete(master.id)}>Удалить</button></td></tr>)}</DataTable></div></AdminLayout>;
}

function AdminSchedule({ workDays, onSave, closedPeriods, onAddClosedPeriod, onRemoveClosedPeriod }: { workDays: WorkDay[]; onSave: (days: WorkDay[]) => void; closedPeriods: ClosedPeriod[]; onAddClosedPeriod: (period: ClosedPeriod) => void; onRemoveClosedPeriod: (id: number) => void }) {
  const [days, setDays] = useState(workDays);
  const [saved, setSaved] = useState(false);
  const [closedDate, setClosedDate] = useState("");
  const [closedStart, setClosedStart] = useState("");
  const [closedEnd, setClosedEnd] = useState("");
  const [closedMessage, setClosedMessage] = useState("");
  const [closedMessageIsError, setClosedMessageIsError] = useState(false);
  function change(index: number, key: "start" | "end" | "breakStart" | "breakEnd", value: string) {
    setSaved(false);
    setDays((current) => current.map((day, itemIndex) => itemIndex === index ? { ...day, [key]: value } : day));
  }
  function toggleDayOff(index: number, isDayOff: boolean) {
    setSaved(false);
    setDays((current) => current.map((day, itemIndex) => itemIndex === index ? { ...day, isDayOff } : day));
  }
  function addClosedPeriod(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!closedDate) {
      setClosedMessage("Укажите дату.");
      setClosedMessageIsError(true);
      return;
    }
    if (Boolean(closedStart) !== Boolean(closedEnd)) {
      setClosedMessage("Укажите время начала и окончания вместе или оставьте оба поля пустыми.");
      setClosedMessageIsError(true);
      return;
    }
    if (closedStart && closedEnd && timeToMinutes(closedStart) >= timeToMinutes(closedEnd)) {
      setClosedMessage("Время начала должно быть раньше времени окончания.");
      setClosedMessageIsError(true);
      return;
    }

    onAddClosedPeriod({ id: Date.now(), date: closedDate, start: closedStart, end: closedEnd });
    setClosedDate("");
    setClosedStart("");
    setClosedEnd("");
    setClosedMessage("Закрытое время добавлено");
    setClosedMessageIsError(false);
  }
  return <AdminLayout title="График работы">
    <div className="card table-card">
      <div className="table-scroll"><table><thead><tr><th>День недели</th><th>Выходной</th><th>Начало работы</th><th>Конец работы</th><th>Начало перерыва</th><th>Конец перерыва</th></tr></thead><tbody>{days.map((day, index) => <tr key={day.day}><td>{day.day}</td><td><label className="day-off-control"><input type="checkbox" checked={day.isDayOff} onChange={(event) => toggleDayOff(index, event.target.checked)} /><span>Выходной</span></label></td><td><input className="table-input" type="time" value={day.start} disabled={day.isDayOff} onChange={(event) => change(index, "start", event.target.value)} /></td><td><input className="table-input" type="time" value={day.end} disabled={day.isDayOff} onChange={(event) => change(index, "end", event.target.value)} /></td><td><input className="table-input break-input" type="time" value={day.breakStart} disabled={day.isDayOff} onChange={(event) => change(index, "breakStart", event.target.value)} /></td><td><input className="table-input break-input" type="time" value={day.breakEnd} disabled={day.isDayOff} onChange={(event) => change(index, "breakEnd", event.target.value)} /></td></tr>)}</tbody></table></div>
      <div className="save-row"><button className="button" onClick={() => { onSave(days); setSaved(true); }}>Сохранить</button>{saved && <span className="saved-message">Изменения сохранены</span>}</div>
    </div>
    <section className="card closed-time">
      <h2>Закрытое время</h2>
      <form className="closed-time-form" onSubmit={addClosedPeriod} noValidate>
        <label className="schedule-date">Дата<input type="date" value={closedDate} onChange={(event) => setClosedDate(event.target.value)} /></label>
        <label className="schedule-date">Начало<input type="time" value={closedStart} onChange={(event) => setClosedStart(event.target.value)} /></label>
        <label className="schedule-date">Окончание<input type="time" value={closedEnd} onChange={(event) => setClosedEnd(event.target.value)} /></label>
        <div className="closed-time-submit">
          <button className="button" type="submit">Добавить</button>
          {closedMessage && <span className={closedMessageIsError ? "closed-time-error" : "saved-message"} role={closedMessageIsError ? "alert" : "status"}>{closedMessage}</span>}
        </div>
      </form>
      {closedPeriods.length > 0 && <div className="table-scroll closed-time-list"><table><thead><tr><th>Дата</th><th>Время</th><th>Действие</th></tr></thead><tbody>{closedPeriods.map((period) => <tr key={period.id}><td>{formatDate(period.date)}</td><td>{period.start && period.end ? `${period.start}–${period.end}` : "Весь день"}</td><td><button className="table-action" type="button" onClick={() => onRemoveClosedPeriod(period.id)}>Снять</button></td></tr>)}</tbody></table></div>}
    </section>
  </AdminLayout>;
}

function DataTable({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return <div className="table-scroll"><table><thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}

function NotFound() {
  return <main className="container narrow"><section className="card empty-message"><h1>Страница не найдена</h1><Link className="button" to="/">На главную</Link></section></main>;
}

function App() {
  const [services, setServices] = useState<Service[]>([]);
  const [masters, setMasters] = useState<Master[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [workDays, setWorkDays] = useState<WorkDay[]>(initialWorkDays);
  const [closedPeriods, setClosedPeriods] = useState<ClosedPeriod[]>([]);

  useEffect(() => {
    void Promise.all([getServices(), getMasters()])
      .then(([apiServices, apiMasters]) => {
        setServices(apiServices.map((service: Service & { duration_minutes?: number }) => ({
          ...service,
          duration: `${service.duration_minutes ?? 60} минут`,
          hall: service.id <= 3 ? "Мужской зал" : "Женский зал",
        })));
        setMasters(apiMasters.map((master: Master) => ({
          ...master,
          position: "Сотрудник",
          specialization: "Парикмахер",
        })));
      })
      .catch(() => {});

    if (localStorage.getItem("staff_token")) {
      void Promise.all([getStaffBookings(), getWorkSchedule(), getClosedPeriods()])
        .then(([apiBookings, apiSchedule, apiClosed]) => {
          setBookings((apiBookings as Array<Record<string, unknown>>).map((booking) => {
            const startsAt = String(booking.starts_at);
            const endsAt = String(booking.ends_at);
            return {
              id: Number(booking.id),
              code: String(booking.code),
              client: String(booking.client_name),
              phone: String(booking.phone),
              service: "",
              master: "",
              date: startsAt.slice(0, 10),
              time: startsAt.slice(11, 16),
              endTime: endsAt.slice(11, 16),
              status: isCancelledBooking(String(booking.status)) ? "Отменена" : "Подтверждена",
            };
          }));
          setWorkDays((apiSchedule as unknown as Array<Record<string, unknown>>).map((day) => ({
            day: String(day.day_of_week),
            start: String(day.work_start ?? ""),
            end: String(day.work_end ?? ""),
            breakStart: String(day.break_start ?? ""),
            breakEnd: String(day.break_end ?? ""),
            isDayOff: Boolean(day.is_day_off),
          })));
          setClosedPeriods((apiClosed as unknown as Array<Record<string, unknown>>).map((period) => ({
            id: Number(period.id),
            date: String(period.date),
            start: String(period.start_time ?? ""),
            end: String(period.end_time ?? ""),
          })));
        })
        .catch(() => {});
    }
  }, []);

  async function cancelBooking(id: number) {
    await cancelStaffBooking(id);
    setBookings((current) => current.map((booking) => booking.id === id ? { ...booking, status: "Отменена" } : booking));
  }
  function editBooking(booking: Booking) {
    const client = window.prompt("Имя клиента", booking.client);
    if (client?.trim()) {
      void updateStaffBooking(booking.id, { client_name: client.trim() })
        .then(() => setBookings((current) => current.map((item) => item.id === booking.id ? { ...item, client: client.trim() } : item)))
        .catch(() => {});
    }
  }
  function editService(service: Service) {
    const name = window.prompt("Название услуги", service.name);
    if (!name?.trim()) return;
    void updateService(service.id, { name: name.trim() })
      .then(() => setServices((current) => current.map((item) => item.id === service.id ? { ...item, name: name.trim() } : item)))
      .catch(() => {});
  }
  function addService() {
    const name = window.prompt("Название новой услуги");
    if (!name?.trim()) return;
    const hall = window.prompt("Зал услуги: Мужской зал или Женский зал", "Мужской зал");
    if (hall !== "Мужской зал" && hall !== "Женский зал") return;
    void createService({ name: name.trim(), price: 0, duration_minutes: 60 })
      .then((created) => setServices((current) => [...current, {
        ...created,
        duration: "60 минут",
        hall,
      }]))
      .catch(() => {});
  }
  function editMaster(master: Master) {
    const name = window.prompt("Имя мастера", master.name);
    if (name?.trim()) {
      void updateMaster(master.id, { name: name.trim() })
        .then(() => setMasters((current) => current.map((item) => item.id === master.id ? { ...item, name: name.trim() } : item)))
        .catch(() => {});
    }
  }
  function addMaster() {
    const name = window.prompt("Имя нового мастера");
    if (name?.trim()) {
      void createMaster({ name: name.trim() })
        .then((created) => setMasters((current) => [...current, {
          ...created,
          position: "Сотрудник",
          specialization: "Парикмахер",
        }]))
        .catch(() => {});
    }
  }

  return <><Header /><Routes>
    <Route path="/" element={<Home services={services} masters={masters} />} />
    <Route path="/booking" element={<BookingPage services={services} masters={masters} onCreate={(booking) => setBookings((current) => [booking, ...current])} />} />
    <Route path="/booking/success" element={<BookingSuccess />} />
    <Route path="/my-bookings" element={<MyBookings onCancel={async (booking) => {
      await cancelClientBooking(booking.code, booking.phone);
      setBookings((current) => current.map((item) => item.id === booking.id ? { ...item, status: "Отменена" } : item));
    }} />} />
    <Route path="/login" element={<Login />} />
    <Route path="/admin/dashboard" element={<AdminDashboard bookings={bookings} />} />
    <Route path="/admin/bookings" element={<AdminBookings
      bookings={bookings}
      services={services}
      masters={masters}
      onAdd={(booking) => {
        const master = masters.find((item) => item.name === booking.master);
        const service = services.find((item) => item.name === booking.service);
        if (!master || !service) return;
        void createStaffBooking({
          master_id: master.id,
          service_id: service.id,
          client_name: booking.client,
          phone: booking.phone,
          starts_at: `${booking.date}T${booking.time}:00`,
        }).then((created) => {
          const raw = created as unknown as Record<string, unknown>;
          setBookings((current) => [{
            id: Number(raw.id),
            code: String(raw.code),
            client: String(raw.client_name),
            phone: String(raw.phone),
            service: service.name,
            master: master.name,
            date: String(raw.starts_at).slice(0, 10),
            time: String(raw.starts_at).slice(11, 16),
            endTime: String(raw.ends_at).slice(11, 16),
            status: "Подтверждена",
          }, ...current]);
        }).catch(() => {});
      }}
      onEdit={editBooking}
      onCancel={cancelBooking}
      onReschedule={async (bookingId, startsAt) => {
        const updated = await updateStaffBooking(bookingId, { starts_at: startsAt });
        const raw = updated as Record<string, unknown>;
        const newStartsAt = String(raw.starts_at);
        const newEndsAt = String(raw.ends_at);
        setBookings((current) => current.map((booking) => booking.id === bookingId
          ? {
              ...booking,
              date: newStartsAt.slice(0, 10),
              time: newStartsAt.slice(11, 16),
              endTime: newEndsAt.slice(11, 16),
            }
          : booking));
      }}
    />} />
    <Route path="/admin/services" element={<AdminServices services={services} onAdd={addService} onEdit={editService} onDelete={(id) => {
      void deleteService(id)
        .then(() => setServices((current) => current.filter((service) => service.id !== id)))
        .catch(() => {});
    }} />} />
    <Route path="/admin/masters" element={<AdminMasters masters={masters} onAdd={addMaster} onEdit={editMaster} onDelete={(id) => {
      void deleteMaster(id)
        .then(() => setMasters((current) => current.filter((master) => master.id !== id)))
        .catch(() => {});
    }} />} />
    <Route path="/admin/schedule" element={<AdminSchedule
      workDays={workDays}
      onSave={(days) => {
        void saveWorkSchedule(days.map((day) => ({
          day_of_week: day.day,
          work_start: day.start || null,
          work_end: day.end || null,
          break_start: day.breakStart || null,
          break_end: day.breakEnd || null,
          is_day_off: day.isDayOff,
        }))).then(() => setWorkDays(days)).catch(() => {});
      }}
      closedPeriods={closedPeriods}
      onAddClosedPeriod={(period) => {
        void addClosedPeriod({
          date: period.date,
          start_time: period.start || null,
          end_time: period.end || null,
          all_day: !period.start && !period.end,
        }).then((created) => setClosedPeriods((current) => [...current, {
          id: created.id,
          date: created.date,
          start: created.start ?? "",
          end: created.end ?? "",
        }])).catch(() => {});
      }}
      onRemoveClosedPeriod={(id) => {
        void removeClosedPeriod(id)
          .then(() => setClosedPeriods((current) => current.filter((period) => period.id !== id)))
          .catch(() => {});
      }}
    />} />
    <Route path="*" element={<NotFound />} />
  </Routes><Footer /></>;
}

export default App;
