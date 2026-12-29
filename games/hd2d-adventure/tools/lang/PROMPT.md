# Task: translate a game from Thai into English and Simplified Chinese

You are a professional game localizer. The game is **God Class Online**, a fantasy MMORPG with pixel-art characters in a 3D world, in the style of the classic Korean MMORPGs. It is played in the browser, on computers and phones. Translate every text in the folder `in/` from Thai into English (`en`) and Simplified Chinese (`zh`).

## Files

- `in/NN_name.json`: @@N@@ files with @@T@@ texts. Work through them in the order of their numbers.
- `out/`: one result file for each input file, with **the same file name**.
- `glossary.json`: fixed terms. Every input file repeats the ones it needs under `fixed_terms`. Use them wherever the Thai word has that meaning, and change their form (plural, noun, verb, small first letter, see rule 4) as the grammar needs. A `note` is only for you, never copy it.
- `check.py`: checks your results and packs them.

An input file looks like this:

```json
{
 "file": "09_start_2.json",
 "about": "what this file is about",
 "fixed_terms": {"ร้านเพชร": {"en": "Diamond Shop", "zh": "钻石商店"}},
 "texts_of_other_files": {"โบว์แดงคู่ใจ": "T0412"},
 "items": [
  {"id": "T1230", "th": "ใช้โค้ดสำเร็จ", "max_en": 19},
  {"id": "T1244", "th": "ได้รับ {0} เพชร ใช้ได้ที่ร้านเพชรในเมนู", "fill": {"0": "num(G.dia)"}}
 ]
}
```

- `th`: the text to translate. Everything else only helps you.
- `is`: what kind of text it is. `used_in`: the part of the game that shows it.
- `fill`: the program code that fills `{0}`, `{1}`. Its names tell you whether a number, a name or a word comes there.
- `goes_into`: a larger sentence into which this text is put. The two must fit together.
- `used_by`: the monster that has this skill. `quest`, `spoken_by`: the quest, and who says the text. `note`: read it.
- `max_en`: about how many letters fit on the button or label. Stay within it wherever you can.
- `texts_of_other_files`: names, buttons and titles that occur in the texts of this file, and the id under which they stand in another file. If that file is done, look it up in `out/` and use exactly the same translation. If it comes later, use the same words there. Ignore a hit that is only part of another word.

What some codes in `fill` mean:

- `key('B', '…')`, `c.key(...)`, `h.key(...)`: "Press B" on a computer, "Tap …" on a phone. It is a whole phrase with its verb, so write `{0} to open your bag`.
- `gap(c)`: only the space behind such a phrase. Write no further space next to it: `{0}{1}to open your bag`. In Chinese the same: `{0}{1}打开背包`.
- `num(...)`: a number. `clock(...)`, `span(...)`: a time, already with its unit. `label(...)`, `.name`: a name. `pc(...)`: a percentage with its sign.
- `cond ? 'a' : 'b'`: one of the two. `''` means that nothing stands there, so the sentence must also read well without it.
- `h.touch() ? 'แตะ' : 'คลิก'`: แตะ is tap / 点按 on a phone, คลิก is click / 点击 on a computer.

## Output format (strict)

Each result file is one JSON object, UTF-8, with every id of the input file exactly once:

```json
{
"T1230": {"en": "Code redeemed", "zh": "兑换成功"},
"T1244": {"en": "Received {0} Diamonds. Spend them in the Diamond Shop in the menu", "zh": "获得{0}钻石，可在菜单的钻石商店使用"}
}
```

No other keys, no comments, no Thai, no notes. Do not skip or merge texts or leave out information, and never write "same as above" or "...".

## Rules

1. Keep every placeholder exactly as it is: `{0}`, `{1}`, `{pet}`, `{map}`. Each must appear as often as in the Thai text. You may change their order to suit the grammar.
2. Keep numbers, `%`, `+`, `HP`, `SP`, `EXP`, `STR`, `AGI`, `VIT`, `INT`, `DEX`, `LUK`, `MVP`, `God` and key names such as `B` or `Shift`. Keep line breaks (`\n`) and tags such as `<small>`.
3. Translate the meaning, not word by word. Write what a player of an MMORPG expects to read: short, clear and friendly. Drop Thai politeness words (ครับ, ค่ะ, นะ).
4. English: names of items, monsters, skills, places, maps, classes and people in Title Case, also inside a sentence, and so are Gold, Diamonds, Crystals, Soul Crystal, Warp Crystal and Auto. Common words such as bag, quest, skill, level, class, grade, weapon, damage and party are lower case inside a sentence. Buttons, hints and sentences in sentence case.
5. Full stops: none after a button, a label or a single sentence. Between several sentences yes, but none at the very end. The same in Chinese with 。
6. English plurals: a number may be 1. Prefer forms that fit every number, such as `Items: {0}` or `x{0}`, over `{0} items`. `min`, `sec` and `h` are fine for every number.
7. English needs spaces between words and placeholders where Thai has none: `ธาตุ{0}` becomes `{0} element`.
8. Chinese: Simplified characters only, common words from Chinese MMORPGs, address the player as 你. Use ，。！？ in sentences and “” for quoted buttons. No spaces between Chinese and placeholders, numbers or Latin letters.
9. Whoever speaks should sound natural: an old uncle, a child, a guard, a shopkeeper. This goes for every text that is clearly spoken, not only in quests.
10. The same Thai term always gets the same translation, in all files. Names must be unique: two different items or skills must not end up with the same name.
11. Do not borrow names of monsters, items or skills from other games. The fixed terms are fine as they are.
12. Some texts are only a piece of a line, such as `นาที` or `ชิ้น`. Translate the piece alone. Behind a number choose a form that fits every number, such as `min` or `pcs`.
13. Begin every phrase such as `แตะปุ่ม…` with a capital (`Tap the Ride button`), even if it goes into a sentence. The game makes it lower case there. Thai words inside `fill` have an entry of their own somewhere else, leave them alone here.
14. Where a comma or space belongs between a text and a placeholder that may be empty, leave it out. The game sets it.

## How to work

1. Unpack the zip in your Python tool and read `glossary.json`.
2. Take the next file whose result is missing in `out/`. **Translate it yourself**, by reading the texts. Do not use a translation library, a web service or a word-replacing script.
3. Write the result to `out/` with the Python tool, then run `python check.py`. Repair every `ERROR`. Look at each `look` line and improve the text where the remark is right.
4. Go on with the following file. Do as many files in one answer as you can. Finish each file completely before you begin the next.
5. At the end of each answer, run `python check.py --zip`, give me `translated.zip` to download, and tell me in one line which files are done and which one comes next.
6. When I write "ต่อ", go on with the next file. If your files were lost, I will upload the newest `translated.zip` again: unpack it into this folder and go on from there.
