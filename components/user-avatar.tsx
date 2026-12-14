import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { avatarUrl } from "@/lib/avatar-url"
import { initials } from "@/lib/format"

/** Photo de profil d'un membre, ses initiales à défaut */
export function UserAvatar({
  user,
  className,
  fallbackClassName,
  ...props
}: {
  user: { id: string; name: string; version: number | Date | null }
  className?: string
  fallbackClassName?: string
} & Omit<React.ComponentProps<typeof Avatar>, "className">) {
  const src = avatarUrl(user.id, user.version)
  return (
    <Avatar className={className} {...props}>
      {src && <AvatarImage src={src} alt="" />}
      <AvatarFallback className={fallbackClassName}>
        {initials(user.name)}
      </AvatarFallback>
    </Avatar>
  )
}
