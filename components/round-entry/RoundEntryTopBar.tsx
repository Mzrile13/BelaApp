import { BackButton } from "@/components/BackButton";

/**
 * Vrh stranice za unos ruke. Trenutni rezultat partije stoji u istom redu s
 * gumbom "Nazad", pa ne produljuje stranicu.
 */
export function RoundEntryTopBar({
  gameId,
  score,
}: {
  gameId: string;
  score: { teamA: number; teamB: number };
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <BackButton fallbackHref={`/game/${gameId}`} />
      <p className="pr-1 text-[12px] font-semibold whitespace-nowrap text-muted">
        <span className="sr-only">Rezultat partije: </span>
        Tim A{" "}
        <span className="mx-0.5 font-bold tabular-nums text-soft">
          {score.teamA} : {score.teamB}
        </span>{" "}
        Tim B
      </p>
    </div>
  );
}
