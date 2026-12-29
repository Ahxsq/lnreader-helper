# v18

Custom JavaScript for [LNReader](https://github.com/LNReader/lnreader): instant translation inside the chapter, in many languages, built for reading web novels and learning English along the way.

<p align="center"><img src="screenshots/bubble-word.jpg" width="360" alt="Bubble with the level and two meanings of one word"></p>

## Features

**Translation bubble**
- Double tap a word to translate it. Drag the selection handles to translate a phrase or a whole sentence.
- Shows up to two meanings, plus the word’s CEFR level (A1–C2) for English novels.
- Tap the bubble to hear the text, long press for slow speech, double tap for the full panel.
- Closes when you scroll or tap outside. Android’s Copy menu keeps working.

<p align="center"><img src="screenshots/bubble-phrase.jpg" width="360" alt="Translation bubble under a selected passage"></p>

**Full panel**
- Meanings grouped by part of speech, with a “Verb / Noun here” hint (English novels).
- The whole sentence translated, with the best meaning in context marked when a match is found.
- Level, definition and word origin where available.
- Translate the paragraph or sentence, and listen at normal or slow speed.

<p align="center"><img src="screenshots/full-panel.jpg" width="360" alt="Full translation panel"></p>

**Reading**
- Appearance: line height, spacing, warm filter, dimming, justified text, AMOLED black.
- A small bottom bar with battery, clock and chapter progress.
- Optional custom font.

## Installation

LNReader limits the size of each custom JS file, so the mod comes in two. Add them in LNReader’s custom JavaScript setting **in this order**:

1. `lnreader-1-levels.js` (word levels and font)
2. `lnreader-2-main.js` (the mod)

Word levels need a recent Android WebView (version 80 or newer).

## Settings

Open them with the ⚙ button at the edge of the page.

| Language | Appearance |
|---|---|
| <img src="screenshots/settings-language.jpg" width="300" alt="Language settings"> | <img src="screenshots/settings-appearance.jpg" width="300" alt="Appearance settings"> |

| Features | Translation panel |
|---|---|
| <img src="screenshots/settings-features.jpg" width="300" alt="Feature settings"> | <img src="screenshots/settings-translation.jpg" width="300" alt="Translation panel settings"> |

| Bottom bar | Bottom bar, more options |
|---|---|
| <img src="screenshots/settings-bar.jpg" width="300" alt="Bottom bar settings"> | <img src="screenshots/settings-bar-more.jpg" width="300" alt="More bottom bar settings"> |

### Keeping your settings

The app may not keep settings after it is closed. To make them permanent, go to **⚙ → Dictionary → Copy ALL settings as code** and paste the result over the two lines `var PRESET` and `var USER_PRESET` at the top of `lnreader-2-main.js`.

## Using your own font

The built-in font is Patrick Hand. Turn it on or off in **⚙ → Appearance → Custom font**.

Want a different one? Send `lnreader-2-main.js` to [Claude](https://claude.ai) together with your font file and ask it to embed the font. Only use fonts whose license allows it.

## Good to know

- Translation needs an internet connection. Selected text is sent to Google Translate (unofficial free endpoint), with MyMemory as a fallback for short text. Such services can be slow or unavailable at times.
- Definitions and word origins come from free online dictionaries, for English only.
- Machine translation can be wrong, especially with names and novel terms.

## Credits

Word levels (merged and reformatted), via [openlanguageprofiles/olp-en-cefrj](https://github.com/openlanguageprofiles/olp-en-cefrj):

- A1–B2: *The CEFR-J Wordlist Version 1.5*, compiled by Yukio Tono, Tokyo University of Foreign Studies ([cefr-j.org](http://www.cefr-j.org/download.html)).
- C1–C2: *Octanove Vocabulary Profile C1/C2 (ver 1.0)* by Octanove Labs, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

Font:

[Patrick Hand](https://fonts.google.com/specimen/Patrick+Hand) © 2012 Patrick Wagesreiter, SIL Open Font License 1.1 (see `OFL.txt`).

---

<div dir="rtl">

## بالعربي

مود JavaScript لتطبيق LNReader بيترجم جوه الفصل لأي لغة تختارها.

- **ضغطتين على كلمة:** فقاعة فيها الترجمة ومستوى الكلمة. اسحب التحديد علشان تترجم جملة.
- **على الفقاعة:** ضغطة للنطق، ومطولة للنطق البطيء، وضغطتين للشاشة الكاملة.
- **التركيب:** ضيف <code>lnreader-1-levels.js</code> الأول، وبعده <code>lnreader-2-main.js</code>.
- **لغة الترجمة:** من ⚙ ثم Language.
- **خط خاص بيك:** ابعت <code>lnreader-2-main.js</code> لـ Claude مع ملف الخط، وهيضيفه في ثواني. استخدم خط رخصته تسمح بكده.

</div>
