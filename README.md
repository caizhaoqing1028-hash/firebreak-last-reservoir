# FIREBREAK · The Last Reservoir

[![make.fun flight game competition](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![Rank](https://make.fun/badge/best-flight-game-20261219-1200/caizhaoqing1028-hash/firebreak-last-reservoir/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![Reward](https://make.fun/badge/best-flight-game-20261219-1200/caizhaoqing1028-hash/firebreak-last-reservoir/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200)

Santa Lucia has two aircraft and one reservoir. Take off, skim the bay, draw a firebreak with the water you can carry and bring your crew back in one piece.

On Windows, open Play.cmd with Node.js 22.18 or newer installed. Alternatively run `node serve.mjs` and visit http://127.0.0.1:49371/ in desktop Chrome with WebGL 2 enabled. Any static HTTP server rooted at game/ also works. There is no installation or build step.

## First flight

Press Enter. Stay level. Hold Space when the ring turns green. The orange strip shows the fire in sections. A pale patch marks water in flight and cyan marks cooling. Join six wet sections and clear the smoke above 52 m. Higher passes scatter the water. Lower passes expose your hull to heat. The fire supplies lift until you put it out.

Press I to switch between full flow and a 54% trail. Use full flow for a short strike, or fly the length of the fire at lower speed with trail flow. Thin cyan lines under the strip mark sections that a continuous drop could cool. The length and estimated hits assume a straight track, steady wind and unchanged release height. The estimate excludes foam and water still falling. Press U to switch between the active objective and a full checklist.

Switch tanks to stretch your run or drop to one side in a crosswind. Expect the heavy wing to dip. Hold Y for a wide foam burst. It uses tank water and a limited additive, costs points and cannot be replenished in the lake. For a refill, slow down over water and retract the wheels. With assist on, hold E under 70 m to skim, scoop and climb. Keep the wings level. To guide a northbound approach, lower the wheels with G, align with the runway and hold B. With assist off you fly the approach and flare yourself.

## Hangar

Before takeoff press N. Drag to orbit the airframe, scroll to zoom. Tab switches aircraft and Enter confirms. The FB–07 Osprey carries 6,000 L and drops 1,300 L/s at full flow. The single-engine K–12 Kite carries 3,600 L, drops 780 L/s and rolls more quickly. Its smaller footprint and lower burn reward precision. A mission can start with less than full tanks.

## Flight deck

Press O to fly from the cockpit on flights 1–8. Hold Tab to lean in and move the mouse sideways to inspect the instruments. Release Tab to look ahead. Flight continues while you look down. The centre instrument shows pitch and bank. The ball below it responds to rudder input.

The red band on the airspeed dial moves as weight and bank change the stall speed. ALT reads metres above the lake. The scale expands above 280 m. AGL reads clearance above terrain. Watch the vertical speed needle as you flare. The right dial shows engine speed in hundreds of RPM, with the exact value below. Night flights use green instrument lighting.

## Controls

| Action | Input |
| --- | --- |
| Bank, push nose down, pull up | A/D, W, S or arrow keys. Hold left mouse and drag from centre |
| Thrust and rudder | Shift/Q or wheel, Z/X |
| Release, select both or one tank | Space or right mouse, C |
| Scoop, gear, brake | E, G, B |
| Cycle views, switch cockpit / chase | V, O |
| Instrument layout in chase view, pilot assist, sound | U, F, M and square brackets |
| Full / trail flow | I |
| Briefings, logbook, manual | T or 1–9, L, H |
| Hangar at briefing, switch aircraft | N, Tab |
| Wide foam burst | Y |
| Pause and restart | P or Esc, R |
| Replay this flight, change playback rate | J at debrief, K in replay |

## Advanced flights

The Long Shift starts facing south. Rotate at 40 m/s. Retract the gear and level off under 70 m. Hold E over the bay. At the far end of the pick-up run, bank right and roll out just before north. Correct for drift using the heading marker. Connect four sections, then set up for runway 36.

Last Train West puts 96 passengers on the viaduct. Each of the four fires must be out before the locomotive reaches it. Use short pulses and watch the wet strip. A long drop between spans leaves too little water for the end of the crossing.

Lifeline replaces the tanks with a sling. Tap E to extend or retract the hook. Fly level at 70 m and below 64 m/s to catch the lift balloon. The 1,420 kg pump swings under the aircraft and raises stall speed. Avoid steep banks. Use Z and X for small corrections. Aim ahead of the moving ship and tap Space when the release cue turns green. The parachute carries your momentum and drifts in the wind. Land inside the 56 m recovery circle. All five external views keep the hook in sight.

Score rewards time, reserve fuel, water on board and connected sections. Damage and wasted drops cost points. A clear gives one star. Low damage and a fast, economical flight each add another. Lifeline awards its extra stars for delivery within 40 m and within 20 m with less than 10% hull damage. The logbook saves scores and the last route per flight in this browser. Replay uses the actual inputs of the most recent sortie until you start another one or reload.

## Local hand-in

Set MAKEFUN_OUTPUT_DIR to a fresh directory and run `node main.ts`. The output contains the playable files, four captures and the dossier. See [ASSETS.md](ASSETS.md) for attribution.
