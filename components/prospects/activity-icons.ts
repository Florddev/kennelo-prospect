import {
  CalendarDays,
  ListTodo,
  Mail,
  MapPin,
  Phone,
  StickyNote,
  type LucideIcon,
} from "lucide-react"

import type { ActivityType } from "@/lib/prospects/constants"

export const ACTIVITY_ICONS: Record<ActivityType, LucideIcon> = {
  note: StickyNote,
  call: Phone,
  email: Mail,
  meeting: CalendarDays,
  visit: MapPin,
  task: ListTodo,
}
