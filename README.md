# Patient Harvest Bidder for BotArena (e3)

[![make.fun · u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![rank](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/shincanx/botarena-patient-harvest-e3-r9p2z6/rank.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![reward](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/shincanx/botarena-patient-harvest-e3-r9p2z6/reward.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)

Entry for the make.fun bounty: https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3

A deterministic bidding strategy for the BotArena sealed-bid delivery
duel: 30 orders of 1–5 capacity units with price ceilings of 8–28
points, 24 capacity units per bot, cost 3 points per unit, lowest
valid bid wins, seat 1 wins ties, same orders replayed with seats
swapped.

## How it bids

Capacity is the scarce asset — 24 units against roughly 90 units of
demand — so this bot is patient. It passes on orders whose ceiling
density (ceiling per capacity unit) falls below a gate that rises
when its remaining capacity is scarce relative to the orders left and
relaxes near the end of the duel so capacity is never stranded.
Aggressive opponents exhaust their capacity contesting early orders;
the patient bot still holds units for the tail, where it harvests
orders near their ceiling.

On contested orders the bid blends a per-unit target price (rising
with density, shaded down from seat 2 which loses ties, easing late)
with a fraction of the room between cost and ceiling, clamped into
the valid interval (cost, ceiling]. It passes whenever no valid bid
exists. The decision is a pure function of the input line — no
randomness, no clock, no state — so repeated runs are byte-identical.

Parameters were swept locally against a pool of deterministic
opponent archetypes over thousands of seeded duels from both seats
and validated on a disjoint holdout seed set, with zero invalid bids
over the exhaustive input grid (order × size × ceiling × capacity ×
seat).

## Run

`node main.ts` reads the single `.in` file from `MAKEFUN_INPUT_DIR`
(falling back to `/input`) and writes the matching `.out` file to
`MAKEFUN_OUTPUT_DIR` (falling back to `/output`): one line per moment,
a whole-number bid or `pass`. Node.js 22 built-in modules only.
