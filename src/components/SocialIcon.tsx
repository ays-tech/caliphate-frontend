import { Facebook, Instagram, Youtube, Send, MessageCircle, Music2 } from 'lucide-react';
import type { SocialKey } from '@/lib/settings';

// Icons for social profile links (lucide has no TikTok/Telegram/WhatsApp/X marks,
// so those use the closest generic icon; the accessible label names the network).
export default function SocialIcon({ name, className = 'w-4 h-4' }: { name: SocialKey; className?: string }) {
  switch (name) {
    case 'facebook':        return <Facebook className={className} />;
    case 'instagram':       return <Instagram className={className} />;
    case 'youtube':         return <Youtube className={className} />;
    case 'telegram':        return <Send className={className} />;
    case 'whatsappChannel': return <MessageCircle className={className} />;
    case 'tiktok':          return <Music2 className={className} />;
    case 'x':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
          <path d="M4 4l16 16M20 4L4 20" />
        </svg>
      );
  }
}
