import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { initials } from "@/lib/format"

/**
 * Avatar d'un prospect : l'icône de son site sur fond blanc (un logo garde
 * ses proportions), ses initiales tant qu'il n'y en a pas
 */
export function ProspectAvatar({
  name,
  iconUrl,
  className,
  fallbackClassName,
}: {
  name: string
  iconUrl: string | null
  className?: string
  fallbackClassName?: string
}) {
  return (
    <Avatar className={className}>
      {iconUrl && (
        <AvatarImage
          src={iconUrl}
          alt=""
          loading="lazy"
          className="border border-black/5 bg-white object-contain p-[14%]"
        />
      )}
      <AvatarFallback className={fallbackClassName}>
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  )
}
