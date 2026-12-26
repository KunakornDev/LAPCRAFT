# LAPCRAFT

A step-by-step course for a laparoscopic box trainer: 36 lessons in 8 levels, from holding a grasper to a hand-sewn bowel join. Built around one box, four instruments (needle holder, forceps, grasper, scissors) and one practice kit.

Every lesson has the same four parts:

1. **Set up** with a 3D model of the pieces for that lesson, which you can turn with a finger, and numbered steps.
2. **Learn the move** in a 3D animation that repeats one step until you say you can do it. Camera view and outside view, slow motion, read aloud, short Thai line under each step.
3. **Practise slowly** without a clock.
4. **Time it**, tick what went wrong, and see your rounds on a graph.

## Rings

| Ring | What it takes | What it opens |
|---|---|---|
| 1 | Two clean rounds inside the first time | The next lesson |
| 2 | Two clean rounds in a row inside the second time | The next level, once every lesson in the level has two |
| 3 | Two in a row inside the top time | Nothing. This is the expert mark |

Any lesson can also be unlocked by hand.

## Run it

It is a plain static site with no build step. Open `index.html`, or turn on GitHub Pages: Settings, Pages, Deploy from a branch, `main`, `/ (root)`.

Results are stored in the browser (`localStorage`). Use **Copy my results** and **Restore results** on the home page to move them to another device or address.

## Change it

| File | What is in it |
|---|---|
| `js/lessons.js` | All lesson text, set-up steps, errors, target times |
| `js/shows.js`, `js/shows2.js` | The animation of each lesson, step by step |
| `js/kit.js` | 3D models of the kit, sculpted in code |
| `js/look.js` | The set-up model of each lesson and its viewer |
| `js/sew.js` | Needle, thread and knots |
| `js/engine.js` | Box, ports, instruments, camera and player |
| `js/app.js`, `style.css` | Pages, rings, timer and graph |

There are no photos in this project. Every model is built from shapes and measurements in `js/kit.js`, so it shows how a piece works, not the exact look of any one kit. Organs are written as solids that melt into each other: change a number and reload to reshape them.

Lessons with `est: 1` use estimated times, not a published standard. They can be made easier or harder on the page.

## Sources

- [FLS proficiency-based curriculum, May 2019](https://www.flsprogram.org/wp-content/uploads/2014/02/Proficiency-Based-Curriculum-updated-May-2019-v24-.pdf): 48 s, 98 s and 112 s targets
- [LASTT](https://gynecolsurg.springeropen.com/articles/10.1007/s10397-009-0547-6): ideas for level 1
- [SUTT](https://pmc.ncbi.nlm.nih.gov/articles/PMC4788330): suturing time limits
- [Advanced Laparoscopic Suturing tasks](https://escholarship.mcgill.ca/downloads/sf2687597): expert means
- [Rosser Top Gun program](https://pmc.ncbi.nlm.nih.gov/articles/PMC3015682): cup drop
- [14-session bowel course](https://www.sages.org/meetings/annual-meeting/abstracts-archive/advanced-laparoscopy-simulation-training-results-of-5-years-of-experience/): full join
- [Hand-sewn anastomosis, step by step](https://pmc.ncbi.nlm.nih.gov/articles/PMC9263307) and a [published checklist](https://pmc.ncbi.nlm.nih.gov/articles/PMC6585891/table/t1)

This is a home-made practice site. It is not an official site of FLS, SAGES or any other program, and finishing it does not mean you are ready to operate. Surgery on patients is learned under supervision.

3D drawing uses [Three.js](https://threejs.org) r160, MIT licence, see `js/three.LICENSE.txt`.
