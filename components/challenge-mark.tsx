import { ManaRow } from "./mana";
export function ChallengeMark({ completed }: { completed: number }) {
  return (
    <div className="challenge-mark" aria-hidden="true">
      <div className="mark-grid" />
      <div className="mark-card mark-back-two" />
      <div className="mark-card mark-back-one" />
      <div className="mark-card mark-front">
        <div className="mark-top">
          <span>COMMANDER</span>
          <span>EDH</span>
        </div>
        <div className="mark-number">
          32<span>DECK CHALLENGE</span>
        </div>
        <div className="mark-bottom">
          <ManaRow colors={["W", "U", "B", "R", "G"]} size={23} />
          <span>{String(completed).padStart(2, "0")} / 32</span>
        </div>
      </div>
      <div className="mark-caption">
        <span>01 — 32</span>
        <span>COLOR IDENTITY</span>
      </div>
    </div>
  );
}
