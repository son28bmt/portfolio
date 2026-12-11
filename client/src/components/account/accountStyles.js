export const panelClass = 'rounded-lg border border-border bg-surface p-4 sm:p-6';

export const inputClass =
  'w-full rounded-md border border-border bg-surface-2 px-3 py-2.5 text-sm outline-none focus:border-accent';

export const primaryButtonClass =
  'inline-flex min-h-11 items-center justify-center rounded-md bg-accent px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-600 disabled:opacity-60';

export const purchaseStatusLabels = {
  pending: 'Đang chờ thanh toán',
  paid: 'Đã thanh toán',
  failed: 'Thanh toán thất bại',
};

const vndFormatter = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
export const formatVnd = (value) => vndFormatter.format(Number(value || 0));
