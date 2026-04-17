import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { formatDistanceToNow, format } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDuration(seconds: number): string {
  if (!seconds) return '0s';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function formatRelativeTime(date: string): string {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
}

export function formatDate(date: string): string {
  return format(new Date(date), 'MMM d, yyyy HH:mm');
}

export function formatPhoneNumber(number: string): string {
  const cleaned = number.replace(/\D/g, '');
  if (cleaned.length === 11 && cleaned.startsWith('1')) {
    return `+1 (${cleaned.slice(1, 4)}) ${cleaned.slice(4, 7)}-${cleaned.slice(7)}`;
  }
  if (cleaned.length === 10) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
  }
  return number;
}

export function getStatusColor(status: string): string {
  const map: Record<string, string> = {
    'active': 'text-emerald-600 bg-emerald-50',
    'completed': 'text-emerald-600 bg-emerald-50',
    'in-progress': 'text-blue-600 bg-blue-50',
    'ringing': 'text-yellow-600 bg-yellow-50',
    'pending': 'text-gray-600 bg-gray-100',
    'failed': 'text-red-600 bg-red-50',
    'no-answer': 'text-orange-600 bg-orange-50',
    'inactive': 'text-gray-400 bg-gray-50',
  };
  return map[status] || 'text-gray-600 bg-gray-100';
}

export function getSentimentColor(sentiment: string): string {
  const map: Record<string, string> = {
    positive: 'text-emerald-600',
    negative: 'text-red-500',
    neutral: 'text-gray-500',
  };
  return map[sentiment] || 'text-gray-500';
}

export function getSentimentEmoji(sentiment: string): string {
  const map: Record<string, string> = {
    positive: '😊',
    negative: '😔',
    neutral: '😐',
  };
  return map[sentiment] || '😐';
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + '...';
}
