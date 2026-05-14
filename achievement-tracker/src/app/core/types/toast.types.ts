export type ToastVariant = 'success' | 'error';

export interface Toast {
  readonly id: string;
  readonly message: string;
  readonly variant: ToastVariant;
}
