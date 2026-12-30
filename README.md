# WorshipMate · Worship guitar chords

Open `index.html` in a modern browser. Keep `assets`, `css` and `js` beside the HTML file. The reference, guitar diagrams and synthesized audio work offline.

## Try it

1. Select Major or Minor, then slide the row of keys. The seven chords and four worship cues follow the key under the glass as you move. Release to keep that key or press Escape to cancel. Tap a key to jump to it, or use the arrows to move one step at a time. The row wraps between B and C.
2. In C major, **Open worship** starts with 4 - 3 - 2 - 5 (F - Em - Dm - G). Choose a different pattern in its dropdown. Tap a chord in the family or the cue, or press 1-7, to see its guitar fingering. Use **Play chord** to hear the shape. Choose ▶ on a cue to hear the whole row, or **+** to add it to Practice.
3. Open **Practice** to write or paste an arrangement. Enter chord names or numbers separated by spaces, bar lines or newlines. Tap a chord in the bottom bar to insert it at the cursor or replace the selected text. Choose **Use example** in an empty draft to try the editor.
4. Choose **Try in minor**. The default keeps the same home note. For example, C G Am F becomes Cm Gm A♭ Fm. Play either version and check it against the melody. Select a converted chord to change it, then choose **Editor** to return to the song.
5. **Reset** returns the reference to C major and restores the default cues. **Clear** in Practice removes the current key's draft after confirmation.

## Writing in Practice

Choose the key beside **Practice** to transpose the song. Changing C major to D major turns `C G/B Am F` into `D A/C♯ Bm G`. The numbers stay the same. The chord bar, playback and any cues you add follow the new key. Undo and Redo include key changes. To compare major and minor versions, use **Try in minor** or **Try in major**.

Use **Names** or **Numbers** on the toolbar to switch the arrangement and the bottom chord bar together. Practice starts in **Names** and remembers your choice across keys. In C major, typing or pasting `1 5 6 4` immediately gives you `C G Am F`. In **Numbers**, finish a chord name with a space or bar line to see its number. Chords without a matching number, such as `G7` and `G/B`, keep their names.

Use **+ Section** to insert a section after the current one, or type a heading in brackets on a line of its own. You can paste mixed notation like this into either mode.

```text
[Verse]
C G | Am F

[Chorus]
4 5 | 3 6
```

- The toolbar can duplicate, move or remove the section containing the cursor. On a phone, open **…** for these actions, **Use example** and **Clear**. Undo and Redo also work with Ctrl+Z and Ctrl+Shift+Z (Command on Mac).
- **Play** follows the chords in order, highlighting the current chord. Bar lines separate groups visually. Use the playback settings for tempo, beats per chord and looping.
- Each main-screen key has its own locally saved draft. Practice remembers the selected song key in that draft. For example, after changing a C major draft to D major, open Practice from C major to resume it. The separate D major draft stays untouched. Undo history lasts until the editor closes.

## Choosing a transition

**Repeat chorus** and **Back to verse** default to **5 - 1**. **Go to coda** defaults to **6 - 2**. All three rows offer the same transitions because any section can start on a different chord. Choose each row independently by matching the second number to the first chord of the next section. Your choices follow key and mode changes until you reset or reload the page.

| Transition | In C major |
| --- | --- |
| 5 - 1 | G - C |
| 6 - 2 (often used for a coda) | Am - Dm |
| 1 - 4 | C - F |
| 1 - 5 | C - G |
| 3M - 6 | E - Am |

**3M** means a major triad on the third note of the scale. In C major, 3 is Em and 3M is E. You can also type 3M in Practice.

## Open worship

| Pattern | In C major |
| --- | --- |
| 4 - 3 - 2 - 5 (default) | F - Em - Dm - G |
| 1 - 4 - 6 - 5 | C - F - Am - G |
| 1 - 6 - 2 - 5 | C - Am - Dm - G |
| 4 - 5 - 6 - 3 | F - G - Am - Em |

## Reading the diagrams

Use standard tuning, E A D G B E from left to right. The diagram for C major reads x 3 2 0 1 0. Skip the lowest string, fret the next two at 3 and 2, leave G open, fret B at 1 and leave high E open. On the enlarged diagram the numbered dots tell you which finger to use. A line across the strings indicates a barre.

Tap **Guitar shapes** or slide its switch to show or hide all seven diagrams. Compact screens start with names and numbers so the worship cues are immediately visible.

## Musical conventions

- The home chord is always 1. Minor means natural minor. The separate dominant seventh example demonstrates a common variation.
- The converter maps the seven basic triads by degree. Use # or ♯ for sharp and b or ♭ for flat. Recognized chords outside that family, including D7 or G/B in C major, need a decision before playback. Unrecognized symbols must be corrected. Beat length applies to the whole draft.
- Each key has its own draft in local browser storage. Moving the site, using another browser or clearing site data may make a draft unavailable. There is no account or cloud sync.

## Development

Run the editor tests with `node --test tests/score.test.js`.

The app uses the portfolio's plain HTML template. The shared header, layout, segmented controls and dialogs live in `css/shared.css` and `js/shared.js`. WorshipMate's mint palette lives in `css/theme.css`. There are no build steps or runtime package dependencies. To host the site, copy `index.html`, `assets/`, `css/`, `js/` and `.nojekyll` together.
