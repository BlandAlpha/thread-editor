import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

// shadcn's class-name helper: merge conditional classes and de-dupe Tailwind
// utilities so later classes win predictably.
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
