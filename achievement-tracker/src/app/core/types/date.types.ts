export interface CalendarDay {
  date: Date;
  dayOfMonth: number;
  isCurrentMonth: boolean;
  isSelected: boolean;
  isToday: boolean;
}

export interface CalendarMonth {
  monthIndex: number;
  name: string;
  isSelected: boolean;
}
