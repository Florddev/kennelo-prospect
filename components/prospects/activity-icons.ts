import {
  Calendar03Icon,
  Call02Icon,
  Linkedin01Icon,
  Location01Icon,
  Mail01Icon,
  StickyNote01Icon,
  TaskDaily01Icon,
} from "@hugeicons/core-free-icons"
import type { IconSvgElement } from "@hugeicons/react"

import type { ActivityType } from "@/lib/prospects/constants"

export const ACTIVITY_ICONS: Record<ActivityType, IconSvgElement> = {
  note: StickyNote01Icon,
  call: Call02Icon,
  email: Mail01Icon,
  linkedin: Linkedin01Icon,
  meeting: Calendar03Icon,
  visit: Location01Icon,
  task: TaskDaily01Icon,
}
