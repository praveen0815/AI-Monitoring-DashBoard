export function formatINR(value: number, compact = false) {
  if (compact && Math.abs(value) >= 1_00_00_000) {
    const crore = value / 1_00_00_000
    return `₹${crore.toLocaleString('en-IN', { maximumFractionDigits: 1 })} Cr`
  }
  if (compact && Math.abs(value) >= 1_00_000) {
    const lakh = value / 1_00_000
    return `₹${lakh.toLocaleString('en-IN', { maximumFractionDigits: 1 })} L`
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value)
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat('en-IN').format(value)
}

export function formatPercent(value: number, digits = 1) {
  return `${value.toFixed(digits)}%`
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso))
}

export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}
