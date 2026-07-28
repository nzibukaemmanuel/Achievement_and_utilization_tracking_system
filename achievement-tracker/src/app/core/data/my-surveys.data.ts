import { FilterOption } from '@core/types/filter-option.types';
import { FeedbackInviteStatus } from '@core/types/feedback-invite.types';

export const MY_SURVEYS_STATUS_OPTIONS: FilterOption[] = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'EXPIRED', label: 'Expired' },
  { value: '', label: 'All' },
];

export const MY_SURVEYS_STATUS_BADGES: Record<
  FeedbackInviteStatus,
  { label: string; classes: string }
> = {
  PENDING: {
    label: 'Pending',
    classes: 'border-brandOrange-100 bg-brandOrange-50 text-brandOrange-800',
  },
  SUBMITTED: {
    label: 'Submitted',
    classes: 'border-brandSuccess-100 bg-brandSuccess-50 text-brandSuccess-800',
  },
  EXPIRED: {
    label: 'Expired',
    classes: 'border-brandGray-100 bg-brandGray-50 text-brandGray-800',
  },
};

export const MY_SURVEYS_EMPTY_STATE: Record<
  FeedbackInviteStatus | '',
  { title: string; description: string }
> = {
  PENDING: {
    title: 'No Pending Surveys',
    description: "You don't have any feedback surveys waiting right now. Check back later.",
  },
  SUBMITTED: {
    title: 'No Submitted Surveys',
    description: "You haven't submitted any surveys yet.",
  },
  EXPIRED: {
    title: 'No Expired Surveys',
    description: "You don't have any expired surveys.",
  },
  '': {
    title: 'No Surveys Yet',
    description: "You don't have any feedback surveys yet.",
  },
};
