export interface CalendarDay {
  date: Date;
  dayOfMonth: number;
  isCurrentMonth: boolean;
  isSelected: boolean;
  isToday: boolean;
  isDisabled: boolean;
}

export interface CalendarMonth {
  monthIndex: number;
  isDisabled: boolean;
  name: string;
  isSelected: boolean;
}

export interface CalendarYear {
  value: number;
  isSelected: boolean;
  isCurrentDecade: boolean;
  isDisabled: boolean;
}

export type DatePickerView = 'day' | 'month' | 'year';
