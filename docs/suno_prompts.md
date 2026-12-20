# C2 HELL — Suno soundtrack prompts

One prompt per song. Paste it into Suno's **Style** box with the **Instrumental** toggle on, and leave Lyrics empty.

Before generating:
- Each campaign has up to 3 tracks that loop and crossfade: **planning** (calm), **operation** (threats on the scope), **critical** (heavy raids). Keep the 3 tracks of a set in the same key (the key is in each prompt).
- Don't add game, composer or artist names: Suno blocks them. The prompts describe the sound instead.
- Trim the intro and fade-out to whole bars so the loop is clean, normalize to about −16 LUFS, and export MP3 to `audio/themes/` (update `THEMES` in `game.js` if the names change).
- Commercial use needs a paid Suno plan at the time you generate.

---

## Modern campaign (`main`) — D minor

**1. main_planning**
```
Instrumental dark ambient cinematic score for a military command center, D minor, 76 BPM, cold analog synth pads, deep sub drone, slow pulsing sequencer, sparse low piano, distant solo french horn playing a bugle call motif, radar sonar pings, tense but calm, no drums, no vocals, no intro, no ending, seamless loop
```

**2. main_operation**
```
Instrumental hybrid orchestral electronic score for modern air defense, D minor, 96 BPM, driving staccato strings, pulsing 80s analog synth arpeggio, low brass stabs, military snare, taiko hits, gated reverb drums, heroic french horn melody, focused and urgent, no vocals, no intro, no ending, seamless loop
```

**3. main_critical**
```
Instrumental epic hybrid orchestral action, D minor, 116 BPM, aggressive ostinato strings, full brass fanfare, heavy taiko and timpani, distorted rock guitar layer, fast synth arpeggios, snare rolls, alarm-like synth stabs, relentless desperate last stand, no vocals, no intro, no ending, seamless loop
```

---

## Korean War 1950–53 (`korea`) — A minor, period sound, no synths

**4. korea_planning**
```
Instrumental 1950s war film score, A minor, 72 BPM, melancholic Korean pentatonic melody on solo daegeum bamboo flute, gayageum plucks, warm string orchestra, muted brass, distant snare, cold winter atmosphere, somber and nostalgic, no synths, no vocals, no intro, no ending, seamless loop
```

**5. korea_operation**
```
Instrumental classic 1950s Hollywood war march, A minor, 100 BPM, military snare cadence, brass section, driving low strings, Korean pentatonic melody on trumpet and flute, timpani, janggu drum accents, gritty and determined, no synths, no vocals, no intro, no ending, seamless loop
```

**6. korea_critical**
```
Instrumental desperate 1950s war film battle score, A minor, 116 BPM, frantic strings, blaring brass, pounding timpani and buk drums, snare rolls, piercing piccolo, Korean pentatonic motif, chaotic winter battle, no synths, no vocals, no intro, no ending, seamless loop
```

---

## Iberia, Spain — Ceuta · Melilla (`iberia_spain`) — E Phrygian

**7. spain_planning**
```
Instrumental modern military ambient with Spanish guitar, E phrygian, 76 BPM, solo nylon guitar flamenco phrases, dark synth pads, low drone, soft cajon pulse, distant trumpet call, Mediterranean night, tense and proud, no vocals, no pop, no intro, no ending, seamless loop
```

**8. spain_operation**
```
Instrumental hybrid orchestral flamenco action, E phrygian, 100 BPM, rasgueado nylon guitar, palmas, cajon, driving staccato strings, pulsing synth bass, heroic trumpet and brass, taiko hits, Mediterranean naval battle, no vocals, no pop, no intro, no ending, seamless loop
```

**9. spain_critical**
```
Instrumental epic hybrid orchestral flamenco, E phrygian, 118 BPM, furious rasgueado guitar, full brass, war drums, ostinato strings, distorted guitar layer, fast palmas, intense last stand, no vocals, no pop, no intro, no ending, seamless loop
```

---

## Iberia, England — Gibraltar (`iberia_england`) — G minor

**10. england_planning**
```
Instrumental British naval cinematic ambient, G minor, 74 BPM, solemn string orchestra, solo cornet hymn-like melody, cold synth pads, low drone, distant field drum, foggy dawn over the Strait, stoic and restrained, no bagpipes, no vocals, no intro, no ending, seamless loop
```

**11. england_operation**
```
Instrumental modern British military hybrid score, G minor, 96 BPM, field snare and bass drum march, brass band, driving strings, pulsing 80s synth arpeggio, gated drums, noble horn theme, Royal Navy at sea, determined, no bagpipes, no vocals, no intro, no ending, seamless loop
```

**12. england_critical**
```
Instrumental epic orchestral battle in 5/4 time, G minor, 116 BPM, relentless col legno strings ostinato, massive brass, timpani, snare rolls, synth bass pulse, dissonant horn calls, overwhelming and menacing, no vocals, no intro, no ending, seamless loop
```

---

## Extras (the game has no code to play these yet)

**13. title_theme** (main menu)
```
Instrumental cinematic main title, D minor, 84 BPM, 80s analog synth arpeggio rising into full orchestra, heroic french horn bugle call motif, taiko, gated reverb drums, cold war techno-thriller, no vocals, no ending, seamless loop
```

**14. victory** (short clip)
```
Instrumental short orchestral victory fanfare, resolving to D major, brass and timpani, triumphant but restrained military feel, 10 seconds, clean ending, no vocals
```

**15. defeat** (short clip)
```
Instrumental short somber orchestral sting, D minor, low strings and solo horn over a fading synth drone, sense of loss, 10 seconds, clean ending, no vocals
```

**16. editor_ambient**
```
Instrumental minimal dark ambient, D minor, 70 BPM, soft analog pads, gentle sequencer pulse, quiet radar room hum, unobtrusive background for focus, no drums, no vocals, no intro, no ending, seamless loop
```
