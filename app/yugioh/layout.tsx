import GameLayoutShell from '@/components/GameLayoutShell';

export default function YugiohLayout({ children }: { children: React.ReactNode }) {
  return <GameLayoutShell game="yugioh">{children}</GameLayoutShell>;
}
