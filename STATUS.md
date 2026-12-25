# Where things are

Newest first. Whoever stops work writes here. Keep it short: git has the details.

## Being worked on
Nobody at the moment.

## The end of the road
25 December 2026: the owner is leaving this one be and carrying on with the desktop version, https://github.com/levigeorgelapsley/godot-gtsj. Don't start anything new here unless asked.

The last thing done, on branch `controller`: the controller is laid out like GTA V (triggers drive, LT and RT aim and fire, a weapon wheel), nobody's asked to set up an Xbox pad any more, and SHOW CONTROLS is on the pause screen. `W.PADTEST(W)` tries every button with a pretend controller, and it's in `check.sh`. Not tried with a real one. **Goes to `main` when the owner says.**

## Live now
Everything on `main`. 25 December 2026: the whole valley from Killea to Lifford, seven jobs, blood, new people, buildings, countryside, light and vehicles. The freeze when getting into some cars is fixed, so are two errors around burning cars and people, an error can't stop the game any more, and far fewer things are drawn each frame.

## Next, if you're stuck for something
1. Anything that comes back from playing it.
2. Speed: most of what's left is the processor sending 350 to 600 things a frame to be drawn. `W.DRAWS` lists them.
3. **Only if asked:** jobs and places to go into in Lifford.

## Known faults
- Ultra says "texture image units" at the post office on some graphics cards (more than 16 pictures in one shader).
- Four and five stars are hard, and nobody has said whether they're too hard.
- Trailers can't be unhitched, damaged or blown up. Boots and bonnets don't open.
- Garden walls and hedges don't stop cars.
- The robot that plays the jobs in the tests is sometimes caught by the guards, or wedges the car, so the check gives each job three goes.
- Not tested: phones, and sounds by ear.

## Old branches
Everything named `part-`, `fix-`, `rev-`, `look-` or `join-` is finished and in `main`. `openworld` is the same as `main`.
