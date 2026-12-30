# LAPCRAFT

A step-by-step course for laparoscopic hand skills: 63 lessons, 55 in ten levels from the first grip to a hand-sewn bowel join, and 8 in an extra level in which you fold a paper crane inside the box. You need no shop kit. Every lesson works with things from home, such as a storage box, pencils, hair ties, a sponge, a rubber glove or a tangerine.

The camera is a rigid 0 degree scope: a straight rod that looks along its own axis. Its case sits on the sloping top of the box. The case slides up and down a slot in that slope and the lens goes in and out, but its angle never changes. A cable takes the picture to a screen on a pole behind the box.

The box in every lesson is the trainer of the home page: white board, front with LAPCRAFT, sloping clear top with three blue ports, two leaning side walls (`js/trainer.js`). A sheet that stands between you and the work goes faint by itself when you turn the outside view.

## How it climbs

| Level | You learn | Published tests inside |
|---|---|---|
| 0 First touch | Hold, pivot, depth | |
| 1 One hand | View, trace, drop, stack, place | LASTT 1 and 2, Rosser cup drop |
| 2 Two hands | Pass, thread, stretch, transfer | LASTT 3, FLS 1, E-BLUS 1 |
| 3 Cut and peel | Straight cut, circle, one layer, dissection | FLS 2, E-BLUS 2 |
| 4 Needle | Load, dancing needle, rings, dots | E-BLUS 3, ALS 1, SUTT |
| 5 Knots | Loop, outside knot, over and under wrap, inside knot, knot ladder, stitch and tie, slip knot | FLS 3, 4 and 5, E-BLUS 4 |
| 6 Every stitch | Row, bite and catch, seam, weak hand, curve, corner, purse-string | SUTT, ALS 6 |
| 7 Tissue | Tie and divide, move the ground, gather on the needle, repair, a whole appendix | |
| 8 Bowel | Join two tubes and pass a water test, then a small tube end to end | 14-session bowel course |
| 9 Master | Bad angle, tight space, one port, one hand, tension, a wide gap, busy mind, exam | ALS 2 to 5 |
| Extra: Paper crane | Grip, turn over and iron a sheet of paper, square base, kite creases, petal folds, thin legs, neck and tail, wings and head, then the whole bird in one go | |

There is no set-up step. Every lesson opens straight on the training. The clock is on the same page as the animation:

1. **Learn.** A 3D animation, built from parts and steps. A part is one stage of the exercise, such as "Stitch 2: the bite". A step is one single move of one hand, or of both at once. Nothing is shown in short: the sixth stitch of a row is shown move by move and at the same speed as the first, so a lesson can have a few hundred steps. The page repeats one step, or one part, until you say you can do it, or plays on. Camera view and outside view, slow motion, read aloud, a Thai line under each step.
   - A dotted line in the colour of the hand shows the way each tip takes in this step, with an arrow head where it ends. "Show path" turns it off.
   - "Other hand" turns the picture of a one-hand lesson over and changes the words, so you see the whole lesson with your weak hand.
   - **Time it** is a box right under the animation, beside the words. Countdown, clock, the three target times on one bar. The animation keeps running while the clock does. Tap the box or press any key to stop, then tick what went wrong in the same box. On a phone the running clock stays at the bottom of the screen, under the animation.
2. **Step up.** Four steps from easy to hard, each with a clear sign that you may go on. Do these without the clock first. Your rounds and their graph are below.

Two things are there only if you want them:

- **What can I practise with?** sits closed under the four steps. It lists things that work, shows a 3D picture you can turn, and has a shop-kit version where there is one.
- **Cover**: the box trainer on the home page, with LAPCRAFT on its front, is a 3D model you can turn by dragging (`js/cover.js`, model in `js/cover-model.js`). `img/cover-*.webp` is the still picture shown while it loads, and in browsers without 3D. It is modelled in code by `cover/render.py` and exported by `cover/model.py`, not from photos. It is decoration only; the lessons do not depend on it.
- **What can I use?** (`#gear`) is a page where you tick what you have. The home page does not link to it. It shows which lessons are ready, which need one more thing, and what to look for next. A guide to making a box is linked from there.

## Rings

| Ring | What it takes |
|---|---|
| 1 | Two clean rounds inside the first time |
| 2 | Two clean rounds in a row inside the second time |
| 3 | Two in a row inside the top time. This is the expert mark |

Nothing is locked. Every lesson and its clock are open from the start, and rings only show how far you have come. The yellow "Next" mark sits on the first unfinished lesson after the last one you finished. A lesson is finished when it has one ring or all four steps done.

## Run it

It is a plain static site with no build step. Open `index.html`, or turn on GitHub Pages: Settings, Pages, Deploy from a branch, `main`, `/ (root)`.

Results are stored in the browser (`localStorage`). Use **Copy my results** and **Restore results** on the home page to move them to another device or address.

## Change it

| File | What is in it |
|---|---|
| `js/lessons.js` | All lesson text, needs, steps up, errors, target times |
| `js/gear.js` | The list of things you can use, English and Thai |
| `js/shows.js`, `js/shows2.js`, `js/shows3.js`, `js/shows4.js`, `js/shows5.js`, `js/shows6.js`, `js/shows7.js` | The animation of each lesson, step by step. `shows4.js` holds the five lessons taken from the first reference film, `shows5.js` the five from the second, `shows6.js` the one from the third, `shows7.js` the eight paper crane lessons from the fourth |
| `js/paper.js` | A sheet of paper that can be folded: the crease pattern, the order of the folds, rolls, squash and petal folds, layers, and the finished bird |
| `js/trainer.js` | The box trainer of the lessons: board, sheets, ports, camera and screen (`BOX`, `makeBox`) |
| `js/home.js` | 3D models of household things, and the storage box of the guide "No box? Make one" (`SCOPE`, `tubParts`) |
| `js/homeset.js` | 3D picture of the things for each lesson, home version |
| `js/kit.js`, `js/look.js` | Shop-kit models, their pictures and the viewer |
| `js/moves.js` | The words for every move of the needle and the knot, English and Thai. `sew.js` opens a step with them by itself |
| `js/sew.js` | Needle, thread and knots: how the needle sits in the jaws, pick-up and squaring, hand-over, the knot (a long U of thread on the pad, the other jaws inside it or outside it, wraps round the tip, one piece of thread of fixed length), pull, slip knot and push |
| `MOVES.md` | Notes on every instrument move in the five reference films, half a second at a time (in Thai) |
| `js/engine.js` | Instruments, camera and player. `PORTS` holds the position of the hand holes, `KIND` the shape of the four instruments. `solve` works out what the jaws hold at every moment and turns them to hold it |
| `check/` | Test that measures every step of every animation, see below |
| `js/app.js`, `style.css` | Pages, rings, timer and graph |

### How a lesson is written

```js
SHOWS.name = { build(s) {
  part(s, ['Title of the part', 'Why', 'Strong hand', 'Weak hand', 'Right when', 'Thai']);   // or in short: [title, why, Thai]
  st(s, ['Title of the step', 'What to do', 'Strong hand', 'Weak hand', 'Right when', 'Thai']);
  s.move('R', [2, 3, -1], 1.2); s.jaw('R', .1, .3);                                          // the moves of this step
} };
```

- One step is one move that you can copy before you go on. If the words need "then" twice, it is two steps.
- Never speed a repeated move up and never leave one out. Put it in a loop and let every round open its own part and steps.
- `Hands` in `js/shows7.js` does the same for paper: grab, press, iron, flip and let go each open their own steps, and `CM` holds the folds of the crane.
- `Sew` opens the steps of a bite, a hand-over, a throw, a slip knot and a cut by itself. `w.words = { key: d => [...] }` gives a lesson its own words for one move, `w.hush = true` keeps it silent.
- Parts in the long form are counted from 0. The fourth value of an `err` row in `js/lessons.js` is that number, so "Watch that step" opens the right part. `{ n: 3 }` as the third argument of `part` sets it by hand.
- Options of `st`: `view: 'out'` for the view from outside, `trail: false` for no dotted line, `lead: { h, f }` for a line that follows the eye of the needle and not the jaws.
- The tip that moves must stay in the picture. In a long wound the scope goes along with the work: `eye: true` for `Sew`, or `s.follow(point, zoom)`. `mid: [x, z]` keeps a hand-over near the middle.
- A long operation can be put together from other lessons: `chain` and `names` in `SHOWS.full`, class `Chain` in `js/engine.js`.

To add something people can practise with: add one line to `js/gear.js`, then put its id into the `need` rows in `js/lessons.js`.

There are no photos in this project. Every model is built from shapes in code. There is no hand in the pictures either: a dot on the handle with a line and a name shows which finger goes where (`s.label` with a pin, see `js/engine.js`). The thumb ring swings back when the jaws open.

## What you see under the surface

Nothing vanishes into a pad. A thread or a needle that is under tissue, or behind an instrument, is drawn hatched, like the dashed hidden line of a drawing (`ghost` and `shade` in `js/engine.js`). So you can follow the needle from the way in to the way out, and the thread from stitch to stitch.

- When the needle is aimed, a red dot marks the way in and a blue ring the way out, with the words In and Out. On tissue that moves, such as the loose tube end, the marks ride on the tissue. They go when the thread is through.
- While the needle is driven, a yellow arrow shows the way its point takes: round the middle of the needle, by a roll of the wrist.
- The needle has a gold band two thirds of the way back from its point. That is where it is held to drive it.
- Thread that comes up from the floor climbs onto the pad and lies on it. Slack cannot sag into the pad.
- The thread is fixed to the eye of the needle, so it goes where the eye goes: down the way in, along the track the needle made, up the way out (`through` in `js/sew.js`). It is never switched from one shape to another.
- Every thread is drawn with points that lie equally far apart along it (`even` in `js/engine.js`). When its shape changes, the part both shapes have in common, such as the stitches that are done, stays where it is. Behind it each bit of thread moves to the place that lies equally far along the new shape, as a thread that slides does (`ropeMix`).
- The last bite of a running seam is not pulled tight: its loop stays, and the closing knot is tied with that double thread as the tail (`loopOut` and `loopEnd` in `js/sew.js`).
- The thread is thinner than the needle, and a knot is a small knot, not a ball.
- A bite goes in at the outer edge of one dot and comes out at the outer edge of the other. With a 26 mm needle and dots 8 mm apart a bite cannot be deep: it is about 1.5 mm under the surface, and you see that part hatched.

## How the jaws hold things

Every instrument is drawn at its real size: a 5 mm shaft, a fork with a hinge pin, jaws 15 to 22 mm long. The needle holder is bare silver metal from jaws to handle, as in the reference films. The other instruments have a black sleeve and a ring in the colour of their hand. So you see at a glance which one holds the needle. The grasper and the Maryland forceps open both jaws, the needle holder has one fixed jaw, the scissor blades slide past each other. The white line on the shaft and the two dials in the corners of the picture show how far each knob is turned.

- A thing is held between the two flat faces, a few millimetres behind the jaw tips, and the jaws stop on it: a jaw never goes through what it holds.
- A wire lies across the jaws. That goes for a needle, a ring and a lace. A wall or a sheet is pinched through its thickness: one jaw in the hole of a tube slice, one outside. A cube is held flat on two opposite sides.
- A cube is not a wire. The jaws are two flat faces that meet at the hinge, so a cube touches them with its edge nearest the hinge. The jaws open until they clear every edge (`solve`, part 5, with `grip.box`). The two sides they take must run along the shaft: as the jaws close, the cube turns square to them.
- A slice of tube is pinched at its rim with the tips, on the side where its wall runs along the shaft: one jaw in the hole, one outside. A flat ring is taken by the edge nearest to the port, one jaw on top and one slipped under. `rimAt`, `edgeAt` and `squareTo` in `js/shows.js` work these places out.
- So the jaws have to be turned to the thing first. The knob turns on the way in and is still before the jaws close. No wrist rolls faster than a wrist can.
- A shaft can only roll round itself and swing in its port. A needle that is driven by a roll of the wrist therefore stands about square to the shaft, and its plane leans back towards the hand holes. It leans no more than 28 degrees (`TILT` in `js/sew.js`): a needle that lies flatter skims along the surface instead of going in. What is left of the angle is taken up in the jaws, where the needle sits a little open. During a bite the jaws turn with the needle, about a third of a turn.
- A needle holder has one fixed jaw and one that swings. It is turned so that the swinging jaw opens upwards: the fixed jaw slides under the needle, the other comes down on it. A needle that lies on the pad is taken with the tips of the jaws.
- The needle is driven until the jaws that hold it are almost on the way in. What has come out by then is taken by the other hand, by the tips of its jaws, clear of the pad. The needle then follows its own curve until its eye is out.
- Nothing appears by itself, and nothing is done in short. A stitch that comes back is shown again move by move (`stitch` in `js/sew.js`). A step in which you only look brings the scope in close (`look`) or walks round the box (`orbit`).
- On the pad a needle lies flat. Picked up, it lies flat in the jaws too. The other instrument pushes its point until it stands square.
- A held needle keeps its angle. It changes only while the jaws are eased and the other instrument pushes it. To change from forehand to backhand it is swung over round its own wire, like a door round its hinge.
- A thread bends where it leaves the jaws, so the jaws do not follow it. Loops of thread lie round the real jaws, and widen when the jaws open inside them.

`js/engine.js` (`solve`) applies these rules to every lesson, so a new animation gets them without extra work. A prop tells the engine how it wants to be held with one line, `userData.grip` (see `js/home.js`). Where jaws must open a certain way without holding anything, a lesson says `s.face(hand, [x, y, z])`. A third value says which way curved jaws must bend: `s.face(hand, [0, 1, 0], [1, 0, 0])` is curved scissors over a sheet, bending to the right. `s.push(cm)` pushes the scope in along its axis.

## Movements you can copy

The animations only show movements that are possible in a real box, so you can copy them with real instruments:

- A shaft always swings in its hand hole. Two shafts never pass through each other and never through an object. A soft object, such as the vessel, rides up on the shaft that slides under it.
- In a knot the wrapping hand goes over the jaws of the other instrument, round in front of its tip, and back underneath. It cannot circle the shaft, because its own shaft is in the way.
- When a needle, a thread or a lace is handed over, the two grips sit side by side, each on the side of its own hand. The shafts do not cross.
- Jaws never go through a loop. The pushing hand stops in front of it and the other hand catches behind it.
- No tip moves faster than a hand can steer a 33 cm lever.
- One hand keeps the long end, and the needle, for the whole knot. Nothing is handed over between throws. The throws differ by where the other jaws are: inside the U for the first and the third, outside it for the second. The twist of the hand is the same every time, so the loop comes out wound the other way, and the two ends change sides at every pull.
- While it ties, a hand holds the needle by its front third. The point stays by its own jaws and the eye leads the thread round the other instrument, so the needle works as a short wand. Before the next bite the needle is loaded again at two thirds. In the lesson Inside knot the needle is put down instead, in view, and the hand holds the thread.
- A slip knot is two hitches made the same way round a long end that is held straight. The other jaws, a little open, ride down the thread and push it. Ordinary throws lock it.
- When one edge is loose, the needle waits and the other hand brings the tissue onto its point.
- Before a bite the other hand waits at the exit, close and low. After it has caught the point, the needle hand lets go and stays low beside the entry, where it steadies the tissue while the needle is drawn out. The needle goes back into the needle holder in the air.
- When a lip is pinched and held, the needle holder lets go of the needle, goes round and takes the point itself. The needle stays in the tissue meanwhile.
- Through one port the shafts are almost parallel. A straight shaft cannot circle a parallel one. So the needle holder pulls back along its own shaft, the grasper draws a small loop of thread in front of its tip, and the needle holder pushes back in through the loop. A throw is tightened along the shafts: one tip goes in past the knot, the other comes out.
- A loop of thread is one piece of fixed length. Before a wrap the hand with the long end carries it towards you and comes back, so the slack lies on the pad as a long, narrow U. The thread then runs almost along the other jaws: the angle between thread and instrument is small, and a loop stays on them. A short U stands across the jaws and its loop slips off the tip. As the thread goes round the jaws the U shrinks by what the wrap takes, and the loop on the jaws is loose. Nothing lies on the jaws until the hand has gone far enough round them. Through one port and inside a cup there is no room for a U: there the slack stands in the air as a C.
- With one hand, the pad is the second hand: the needle is lifted by its thread, set down and taken again, and parked on the pad between moves. Hitches are carried round the short end, which leaves through the same port and is kept tight.

- Scissors only cut the way they point: away from their own port. They cannot be turned sideways. So in the two cutting lessons the cloth hangs from one peg and the grasper swings it round that peg until the line runs along the blades. Curved blades point into the turn. One hand reaches from the front round the side opposite to it and over the top. Then the scissors change hands for the other side.
- Peel does not come off by itself. A strip leaves the fruit only as far as it is pulled, from the top down. It stops at a white line of pith, the forceps go into that line closed, open, and come out closed, and the strip comes a little further. The fruit is turned so that the next strip faces the hands.

The items before these two come from a frame-by-frame reading of the training films. The notes are in `MOVES.md`.

### Paper

- The paper is one sheet, 7.5 cm square, with the real crease pattern of a crane. Every fold turns the same sheet, layer by layer, so nothing is swapped for a new shape.
- A straight shaft cannot reach round a sheet. An edge is gripped only when it faces the port of the hand that takes it, so the paper is turned first.
- A big fold comes over as a soft roll. It gets its crease from the closed jaws, curve up, from the middle out to both ends. A small flap stays a little open until it is ironed.
- Closed jaws press on one point and the paper can turn round it. Open jaws press on two points and it cannot.
- Under the name of each hand the page lists the turns of its knob in that step, one after the other, in degrees and with their direction (turns under 20 degrees are left out). These numbers are worked out from the ports, the shafts and the paper in the animation. They are not read from the film.

`check/` measures all of this for every step of every lesson. It needs Node and Chrome:

```
npm i puppeteer-core
node check/run.js scan     # shaft against shaft
node check/run.js scan2    # shaft through an object, speed, depth
node check/run.js scan3    # the jaws: how fast they roll, whether their faces lie on what they hold
node check/view.js         # does every hand that moves stay in the camera picture?
node check/run.js scan4    # paper: a shaft through the sheet, paper under the board, stretched paper
node check/lint.js         # what cannot be: jaws in a solid thing, things in the air, threads that jump, how deep the needle goes, steps in which nothing moves
```

Run it after you change an animation. A line that starts with `XX` names the lesson, the step and the moment that is not possible. Known and left as it is: `scan4` reports the standing bird (crane7 steps 5 and 6, crane8 step 11) as stretched, because its wings and back are drawn as soft bends, not as hard folds.

Lessons with `est: 1` use estimated times, not a published standard. They can be made easier or harder on the page. Published times were set on standard boards with real instruments, so with home-made gear they are a direction, not an exam result.

## Sources

- Film: "Laparoscopic Training Basic", YouTube channel @Drlessismore71. Over wrap and under wrap, dancing needle, surgeon's knot, slip knot, left-hand suture, move the ground, end-to-end anastomosis. Read half a second at a time, see `MOVES.md`. No pictures from it are used
- Film: "Laparoscopic Training Basic 3", same channel. Single-port training: wrap drill, knot ladder and an end-to-end join of two thin tubes with all stitches placed before any is tied; then one-hand training. Read the same way. It gave the loop of thread that stands in the air (now only in One port and Sew in a cup), the pull-back-and-push-through wrap of One port, the bare metal needle holder, and the lesson One hand only. No pictures from it are used
- Film: "Laparoscopic Training Basic 2", same channel. Wrap drill, knot ladder, stitch and knot on felt, repeated bite on a ring, the same three through a single site, gathering a thin sheet on the needle, closing a wide gap in thick foam. Read the same way. No pictures from it are used
- Film: J. J. Woo, "Laparoscopic Intracorporeal Suturing: Fundamentals with Tips and Tricks for New Learners". Needle points A, B and C, back loading, loading and the practice throw, the stitch, and two ways to tie: drop needle and hold needle. It gave the knot of the whole site: a long U that keeps the angle between thread and instrument small, the other instrument inside the U and then outside it, one hand on the long end throughout. Read from pictures and captions, see `MOVES.md`, part 6. No pictures from it are used
- Film: "Laparoscopic Training Basic 4", same channel. A paper crane folded with two Maryland forceps, shown at three times normal speed. Read the same way. It gave the extra level. No pictures from it are used
- [FLS manual skills guidelines](https://www.flsprogram.org/wp-content/uploads/2014/03/Revised-Manual-Skills-Guidelines-February-2014.pdf): what each of the five tasks asks for, step by step. Double throw, two singles, needle changes hands before each throw (the lessons here keep the long end in one hand, as in the Woo film)
- Instruments: jaw lengths of 5 mm Maryland forceps (21 mm) and Johann graspers (24 mm) from the [Olympus HiQ catalogue](https://medical.olympusamerica.com/sites/default/files/us/files/pdf/HiQ-Product-Catalog.pdf); needle holder jaws and their hard inserts from [laparoscopic.md](https://laparoscopic.md/instruments/needle-driver)
- How a needle is handed over and held: the helping instrument takes it near the point and turns it so that the needle holder can take it square to the jaws, described in the background of [US patent 6,663,641](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/6663641)
- Knot and needle moves: [Edinburgh standard laparoscopic knot](https://surgery.ed.ac.uk/clinical-specialties/generalanduppergi-surgicalunit/surgicaltraining/standardknot), [loop and winding methods compared](https://pmc.ncbi.nlm.nih.gov/articles/PMC4789041), [intracorporeal suturing notes](https://laparoscopyhospital.com/v44.htm), [suturing checklist](https://trialsjournal.biomedcentral.com/articles/10.1186/s13063-015-1145-8/tables/1): needle held at one half to two thirds, square to the shaft, a correct C-loop
- [FLS proficiency-based curriculum, May 2019](https://www.flsprogram.org/wp-content/uploads/2014/02/Proficiency-Based-Curriculum-updated-May-2019-v24-.pdf): 48, 98, 53, 136 and 112 s
- [E-BLUS, European Association of Urology](https://uroweb.org/education/online-education/surgical-education/laparoscopy/): 126, 151, 268 and 360 s
- [Advanced Laparoscopic Suturing benchmarks](https://pubmed.ncbi.nlm.nih.gov/27776755/): needle handling 169 s, off-set camera forehand 158 s and backhand 189 s, confined space 181 s, under tension 379 s, continuous 416 s. How the tasks were built: [thesis](https://escholarship.mcgill.ca/downloads/sf2687597)
- [LASTT](https://gynecolsurg.springeropen.com/articles/10.1007/s10397-009-0547-6): camera, hand-eye and two-hand exercises
- [SUTT](https://pmc.ncbi.nlm.nih.gov/articles/PMC4788330): suturing time limits
- [Rosser Top Gun program](https://pmc.ncbi.nlm.nih.gov/articles/PMC3015682): cup drop
- [14-session bowel course](https://www.sages.org/meetings/annual-meeting/abstracts-archive/advanced-laparoscopy-simulation-training-results-of-5-years-of-experience/), [hand-sewn anastomosis step by step](https://pmc.ncbi.nlm.nih.gov/articles/PMC9263307), [published checklist](https://pmc.ncbi.nlm.nih.gov/articles/PMC6585891/table/t1)
- Training at home: [tablet trainer against a standard box, randomised](https://pmc.ncbi.nlm.nih.gov/articles/PMC5265906), [review of low-cost trainers](https://pmc.ncbi.nlm.nih.gov/articles/PMC5216104), [phone and box trainer](https://pmc.ncbi.nlm.nih.gov/articles/PMC4204270)
- Market models: [clementine for dissection](https://scholar.usuhs.edu/en/publications/low-hanging-fruit-a-clementine-as-a-simulation-model-for-advanced/), [chicken wing for the appendix](https://pmc.ncbi.nlm.nih.gov/articles/PMC11492969/)

This is a home-made practice site. It is not an official site of FLS, SAGES, EAU or any other program, and finishing it does not mean you are ready to operate. Surgery on patients is learned under supervision.

3D drawing uses [Three.js](https://threejs.org) r160, MIT licence, see `js/three.LICENSE.txt`.
