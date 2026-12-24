# TraceBell

A classroom prototype that learns three ways to ask for something. Open **index.html** after extracting the whole folder. No account, build step, connection or package install is required.

## A one-minute experiment

1. Draw a flat line left to right, about a hand’s width. The standard model should hesitate. Open **How did it decide?** to see the distances.
2. Tap **Teach** on the middle card. Enter “Please slow down.” Draw three nearly flat lines in the same direction and save.
3. Draw another line from left to right at a different height. Check the preview. Select **Show card** to enlarge it. Nothing is sent to anyone.
4. Try training with a vertical downstroke instead. The third card already uses it. The example set is rejected, and Cancel keeps the current model.
5. You can also tap a phrase or press 1, 2 or 3 and select **Show card**. Escape closes the large card. Reload to erase personal changes.

## Model

This is a small supervised instance-based classifier. Each session begins with three synthetic examples for each of three messages. Teaching replaces one set. Each stroke becomes 32 points equally spaced by distance traveled. We center the bounding box and divide both axes by its longer side to keep aspect ratio and direction. A dot, a span below 22 CSS pixels, or a path longer than 4.5 spans yields no guess.

Each card’s distance is the mean of the two lowest root-mean-square point distances to its examples. We withhold a suggestion if the lowest distance exceeds 0.115 or the gap to the next card is below 0.058. These are distances, not probabilities. Teaching checks every sample against its two remaining same-card examples and all competing cards. It also rejects a set whose pairwise distances exceed 0.115. Repeating identical samples can pass that check without teaching the model much about variation.

## Reproduce the stress test

The optional benchmark uses a local Node.js installation with no extra packages. From the extracted directory run these two commands.

    node bench.cjs
    node bench.cjs --broad

The first uses development seed 67451. An earlier 0.165 cutoff allowed 150 of 150 U-shaped curves to trigger a suggestion. Tightening it to 0.115 reduced false guesses in the development set to zero. The second command uses a separate seed, 3910703, with wider variation in stroke width, jitter, curve height, slope and sampling. It generates 150 paths per profile and tests three groups.

| Synthetic test | Correct | Wrong card | No guess |
| --- | ---: | ---: | ---: |
| Default arch, check and downstroke | 423 | 0 | 27 |
| Six unfamiliar shapes | 0 | 3 | 897 |
| After teaching a horizontal stroke in place of the check | 401 | 0 | 49 |

The six unfamiliar shapes are a U, a wave, a loop, a reversed arch, a rising diagonal and an upstroke. All three false matches came from the U. A forced nearest-card baseline always proposes a card, even for all 900 unfamiliar inputs. It gets 450 of 450 familiar shapes right with the default model and 449 of 450 after teaching. Abstaining trades coverage for fewer false suggestions. The final suite uses fresh random draws, so differences between the two familiar suites are not a paired comparison. The before/after fields show a separate fixed horizontal probe scored on both models.

## Limits and credits

This is a simulation, with no student data or classroom trial. Users who cannot draw a continuous stroke may find direct selection easier. A near miss can still yield an unwanted suggestion, and some comfortable movements may never be accepted. Every match must be checked before it is enlarged. Keep private information off a shared screen. Traces and labels stay in page memory. The app sets no cookies and makes no network requests.

OpenAI Codex generated the implementation, interface, SVG art, synthetic examples, evaluation code and documentation for this solo entry. The model runs entirely in JavaScript. No pretrained model, third-party assets or external data were used. Fonts are supplied by the device.
