# Life RPG

Turn real actions into XP, levels, and ranks. The launch build starts with an empty board: each player adds their own good actions and the habits they want to stop.

## What changed in 2.0

- No default positive or negative habits
- Logical XP: 1 focused minute = 2 XP, with diminishing returns after 60 minutes on the same item
- Daily quests generated from the player's own catalog
- Launch-ready empty states, onboarding, and a warmer visual system
- Existing personal saves keep only the items that player actually used

## Run

This is a static PWA. Serve the folder and open `index.html`.

```bash
python3 -m http.server 8000
npm test
```

Progress stays on the device unless encrypted sync is turned on.
