import { LogoMark } from '@prompttoppt/ui/logo'

const TONES = ['bg-[#181b25] text-white', 'bg-white text-[#181b25]', 'bg-[#d13f0f] text-white', 'bg-[#ffd84d] text-[#181b25]', 'bg-[#0f7b5a] text-white', 'bg-[#5b21b6] text-white']

/** "their name" and "ours" as two tiles on a dotted grid, with a VS between them (the picture of a comparison card). The other tool's tile is a monogram we draw, never its own logo. */
export function VersusTile({ name, tone }: { name: string; tone: number }) {
  const letters = name.replace(/[^A-Za-z ]/g, ' ').trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || name[0]!.toUpperCase()
  return (
    <div aria-hidden className="flex items-center justify-center gap-5 border-y-2 border-foreground bg-[#f3f4ff] py-9" style={{ backgroundImage: 'radial-gradient(#c9ceff 1.5px, transparent 1.5px)', backgroundSize: '18px 18px' }}>
      <span className="rounded-[22px] border-2 border-foreground bg-white p-2 shadow-[3px_4px_0_0_#181b25]"><LogoMark size={68} title={null} /></span>
      <span className="rounded-full bg-[#dfe3ff] px-3 py-1 font-heading text-sm font-extrabold text-primary">VS</span>
      <span className={`grid h-[88px] w-[88px] place-items-center rounded-[22px] border-2 border-foreground font-heading text-3xl font-extrabold shadow-[3px_4px_0_0_#181b25] ${TONES[tone % TONES.length]}`}>{letters}</span>
    </div>
  )
}
