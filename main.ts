// Patient Harvest Bidder for the BotArena sealed-bid delivery duel (e3).
//
// Short note on how this strategy chooses a bid:
// Capacity is the scarce asset: both bots hold 24 units against roughly
// 90 units of demand over 30 orders, so winning early orders cheaply is
// usually a trap. Aggressive opponents fill their capacity on the first
// orders they contest; a patient bot that only contests dense orders
// (high ceiling per capacity unit) still holds capacity for the tail of
// the duel, where it can harvest orders near their ceiling unopposed.
//
// Concretely, for each moment (order, size, ceiling, capacity, seat):
//   * pass when no valid bid exists (size above capacity left, or the
//     ceiling is not above the cost of 3 points per unit);
//   * pass when the ceiling density (ceiling / size) is below a gate
//     that rises when capacity is scarce relative to the orders left
//     and relaxes as the duel runs out, so leftover capacity is spent
//     rather than stranded;
//   * otherwise bid a blend of a per-unit target price (rising with
//     density, shaded down from seat 2 which loses ties, and easing
//     late in the duel) and a fraction of the room between cost and
//     ceiling, clamped into the valid interval (cost, ceiling].
// The parameters were swept locally against a pool of deterministic
// opponent archetypes (reference midpoint, ceiling, floor, per-unit
// targets, margin, density, scarcity, patient and fixed-random bots)
// over thousands of seeded duels played from both seats, then checked
// on a separate holdout seed set. The strategy is a pure function of
// the input line: no randomness, no clock, no state between lines, so
// two runs on the same input write identical bytes.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const COST_PER_UNIT = 3;
const ORDERS_IN_DUEL = 30;

// Swept parameters, refined by a second local search round against
// the same archetype pool plus patient/ceiling-late opponents, and
// validated on holdout seeds disjoint from the training seeds. The
// refinement mainly deepened the seat-2 shade (seat 2 must bid under
// a tied rival to win, so a near-unit shade converts ties into wins
// at a small margin cost) and raised the room fraction, which lifts
// bids on very dense orders toward the ceiling where the harvest is.
const P0 = 8.2225; // base per-unit target price
const P_DENSITY = 0.8003; // target rises with ceiling density
const P_SCARCE = -0.1335; // scarcity acts through the gate, not price
const F0 = 0.6988; // base fraction of the cost-to-ceiling room
const F_SCARCE = 0.5044; // room fraction rises with scarcity
const W_UNIT = 0.8506; // blend weight on the per-unit target
const GATE0 = 4.3086; // base density gate for contesting an order
const GATE_SCARCE = 1.0761; // gate rises when capacity is scarce
const SEAT2_SHADE = -0.9922; // seat 2 loses ties, so shade down
const LATE = 0.4197; // gate and price relax as the duel ends

function clamp(x: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, x));
}

// Decide one moment. Returns a valid whole-number bid, or null to pass.
function decide(
  order: number,
  size: number,
  ceiling: number,
  capacity: number,
  seat: number,
): number | null {
  const cost = COST_PER_UNIT * size;
  if (size > capacity || ceiling <= cost) return null;

  const ordersLeft = ORDERS_IN_DUEL + 1 - order;
  // Scarcity of own capacity against the demand still to come. High
  // when few units remain for many orders; near zero when capacity
  // is plentiful or the duel is almost over.
  const scarce = clamp((ordersLeft * 3) / (capacity + 6) - 0.7, 0, 1.5);
  const density = ceiling / size;
  const lateFrac = order / ORDERS_IN_DUEL;

  const gate = GATE0 + GATE_SCARCE * scarce - LATE * lateFrac;
  if (density < gate) return null;

  const perUnit =
    P0 +
    P_DENSITY * (density - 6) +
    P_SCARCE * scarce +
    (seat === 2 ? SEAT2_SHADE : 0) -
    LATE * 2 * lateFrac;
  const byUnit = perUnit * size;
  const roomFrac = clamp(F0 + F_SCARCE * scarce, 0, 1);
  const byRoom = cost + 1 + roomFrac * (ceiling - cost - 1);
  const blended = Math.round(W_UNIT * byUnit + (1 - W_UNIT) * byRoom);
  return clamp(blended, cost + 1, ceiling);
}

function main(): void {
  const files = readdirSync(process.env.MAKEFUN_INPUT_DIR || "/input")
    .filter((f) => f.endsWith(".in"))
    .sort();
  mkdirSync(process.env.MAKEFUN_OUTPUT_DIR || "/output", { recursive: true });
  for (const file of files) {
    const text = readFileSync(
      join(process.env.MAKEFUN_INPUT_DIR || "/input", file),
      "utf8",
    );
    const lines = text.split("\n").filter((l) => l.trim().length > 0);
    const n = Number(lines[0].trim());
    const answers: string[] = [];
    for (let i = 1; i <= n; i++) {
      const parts = lines[i].trim().split(/\s+/).map(Number);
      const [order, size, ceiling, capacity, seat] = parts;
      const bid = decide(order, size, ceiling, capacity, seat);
      answers.push(bid === null ? "pass" : String(bid));
    }
    writeFileSync(
      join(process.env.MAKEFUN_OUTPUT_DIR || "/output", file.replace(/\.in$/, ".out")),
      answers.join("\n") + "\n",
    );
  }
}

main();
