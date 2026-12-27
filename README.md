# WorshipMate · Worship guitar chords

Open `index.html` in a modern browser. Keep `assets`, `css` and `js` beside the HTML file. The reference, guitar diagrams and synthesized audio work offline.

## Try it

1. Tap a key, drag along the selector or use the arrow keys while the selector has focus. On short screens, choose a key from the dropdown. Select Major or Minor to update the seven chords and four worship cues together.
2. In C major, **Open worship** shows F → Em → Dm → G for the 4-3-2-5 call. Tap a chord in the family or the cue, or press 1-7, to see its guitar fingering. Use **Play chord** to hear the shape. Choose ▶ on a cue to hear the whole row, or **+** to add it to Practice.
3. In **Practice**, enter chord names or numbers separated by spaces. You can also tap the buttons below the sections to append chords to the selected row. Use **+ Section** to add another row. Section names are editable.
4. Choose **Try in minor**. The default keeps the same home note. For example, C G Am F becomes Cm Gm A♭ Fm. Play either version and check it against the melody. Select any converted chord to edit it.
5. **Reset** returns the reference to C major. **Clear** in Practice removes the current key's draft after confirmation.

## Reading the diagrams

Use standard tuning, E A D G B E from left to right. The diagram for C major reads x 3 2 0 1 0. Skip the lowest string, fret the next two at 3 and 2, leave G open, fret B at 1 and leave high E open. On the enlarged diagram the numbered dots tell you which finger to use. A line across the strings indicates a barre.

Use **Guitar shapes** to show all seven diagrams. Compact screens start with names and numbers so the worship cues are immediately visible.

## Musical conventions

- The home chord is always 1. Minor means natural minor. The separate dominant seventh example demonstrates a common variation.
- The worship cues are starting points. For returns, name a section Verse or Chorus to show its opening chord after the 5.
- The converter maps the seven basic triads by degree. Use # or ♯ for sharp and b or ♭ for flat. Recognized chords outside that family, including D7 or G/B in C major, need a decision before playback. Unrecognized symbols must be corrected. Beat length applies to the whole draft.
- Each key has its own draft in local browser storage. Moving the site, using another browser or clearing site data may make a draft unavailable. There is no account or cloud sync.

## Development

The app uses the portfolio's plain HTML template. The shared header, layout, segmented controls and dialogs live in `css/shared.css` and `js/shared.js`. WorshipMate's mint palette lives in `css/theme.css`. There are no build steps or runtime package dependencies. To host the site, copy `index.html`, `assets/`, `css/`, `js/` and `.nojekyll` together.
