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

export interface CalendarYear {
  value: number;
  isSelected: boolean;
  isCurrentDecade: boolean;
}

export type DatePickerView = 'day' | 'month' | 'year';
