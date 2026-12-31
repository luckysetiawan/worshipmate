# WorshipMate · Worship guitar chords

Open `index.html` in a modern browser. Keep `assets`, `css` and `js` beside the HTML file. The reference, guitar diagrams and synthesized audio work offline.

## Try it

1. Select Major or Minor, then slide the row of keys. The seven chords and four worship cues follow the key under the glass as you move. Release to keep that key or press Escape to cancel. Tap a key to jump to it, or use the arrows to move one step at a time. The row wraps between B and C.
2. In C major, **Open worship** starts with 4 - 3 - 2 - 5 (F - Em - Dm - G). Choose a different pattern in its dropdown. Tap a chord in the family or the cue, or press 1-7, to see its guitar fingering. Use **Play chord** to hear the shape. Choose ▶ on a cue to hear the whole row, or **+** to add it to Practice.
3. Open **Practice** to write or paste an arrangement. Enter chord names or numbers separated by spaces, bar lines or newlines. Tap a chord in the bottom bar to insert it at the cursor or replace the selected text. Choose **Use example** in an empty draft to try the editor.
4. Choose **Try in minor**. The default keeps the same home note. For example, C G Am F becomes Cm Gm G♯ Fm. Play either version and check it against the melody. Select a converted chord to change it, then choose **Editor** to return to the song.
5. **Reset** clears Practice and restores C major, the default cues and playback settings. **Clear** inside Practice removes the shared song after confirmation.

## Writing in Practice

Change the song key on the main screen or beside **Practice** to transpose the song. Changing C major to D major turns `C G/B Am F` into `D A/C♯ Bm G`. The numbers stay the same. The chord bar, playback and any cues you add follow the new key. Undo and Redo in Practice also update the main screen. To preview the opposite mode without changing the song, use **Try in minor** or **Try in major**.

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
- Practice and the main screen share one song key. After you move the slider, Practice transposes the song when you reopen it, before adding any new chords or cues. Switching Major and Minor maps family chords by degree. Other chords keep their quality and shift by the change in home note. Undo history lasts until the editor closes.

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

Tap a numbered dot in the enlarged diagram to see the finger, fret and string. You can also use Tab to focus a dot and press Enter or Space. Strings run from the 6th (low E) on the left to the 1st (high E) on the right. The fret number counts from the nut even when the diagram starts higher up the neck.

Tap **Guitar shapes** or slide its switch to show or hide all seven diagrams. Compact screens start with names and numbers so the worship cues are immediately visible.

## Musical conventions

- The home chord is always 1. Minor means natural minor. The separate dominant seventh example demonstrates a common variation.
- All keys, chords and guitar diagrams use sharp names. Practice accepts both sharp and flat input, including slash chords. For example, typing `Bb/D` gives `A♯/D`.
- The converter maps the seven basic triads by degree. Recognized chords outside that family, including D7 or G/B in C major, need a decision before playback. Unrecognized symbols must be corrected. Beat length applies to the whole draft.
- The song stays in memory only while this page is open. Close and reopen Practice to resume it. Reset or refresh starts fresh. Copy your chords before leaving if you want to keep them.

## Development

The app uses the portfolio's plain HTML template. The shared header, layout, segmented controls and dialogs live in `css/shared.css` and `js/shared.js`. WorshipMate's mint palette lives in `css/theme.css`. There are no build steps or runtime package dependencies. To host the site, copy `index.html`, `assets/`, `css/`, `js/` and `.nojekyll` together.
