from datetime import date, time

from pydantic import BaseModel, Field, model_validator


class WorkScheduleResponse(BaseModel):
    id: int
    day_of_week: str
    work_start: time | None = None
    work_end: time | None = None
    break_start: time | None = None
    break_end: time | None = None
    is_day_off: bool

    model_config = {"from_attributes": True}


class WorkScheduleSave(BaseModel):
    day_of_week: str = Field(min_length=1, max_length=50)
    work_start: time | None = None
    work_end: time | None = None
    break_start: time | None = None
    break_end: time | None = None
    is_day_off: bool = False

    @model_validator(mode="after")
    def validate_hours(self):
        if not self.is_day_off:
            if self.work_start is None or self.work_end is None:
                raise ValueError("Рабочие часы обязательны для рабочего дня")
            if self.work_start >= self.work_end:
                raise ValueError("Начало работы должно быть раньше окончания")
            if self.break_start is not None or self.break_end is not None:
                if self.break_start is None or self.break_end is None:
                    raise ValueError("Перерыв должен иметь начало и конец")
                if self.break_start >= self.break_end:
                    raise ValueError("Начало перерыва должно быть раньше окончания")
                if self.break_start < self.work_start or self.break_end > self.work_end:
                    raise ValueError("Перерыв должен находиться внутри рабочих часов")
        return self


class ClosedPeriodResponse(BaseModel):
    id: int
    date: date
    start_time: time | None = None
    end_time: time | None = None
    all_day: bool

    model_config = {"from_attributes": True}


class ClosedPeriodCreate(BaseModel):
    date: date
    start_time: time | None = None
    end_time: time | None = None
    all_day: bool = False

    @model_validator(mode="after")
    def validate_period(self):
        if self.all_day:
            return self
        if self.start_time is None or self.end_time is None:
            raise ValueError("Укажите начало и конец закрытого времени")
        if self.start_time >= self.end_time:
            raise ValueError("Начало закрытого времени должно быть раньше окончания")
        return self