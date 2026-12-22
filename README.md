# Dude, Make Waves!

**The fourth Dude racer from Jolly Chubby Studio**  
Thirty-two hatchlings, one moonlit beach, 85 seconds until dawn. Beat the pack to the floating finish line beyond the surf. Crossing in time earns a finishing place. First across wins.

## Play

Open the offline edition in a WebGL browser, or serve the repository root as a static site. Tap a turtle to choose, drag the leader to inspect, and choose **Hit the Surf!** The button marked 繁 switches to Traditional Chinese.

| Action | Keyboard | Touch | Standard controller |
| --- | --- | --- | --- |
| Choose | ← → or 1–5 | Tap a turtle or swipe | LB / RB |
| Start | Enter | Hit the Surf! | A |
| Steer | ← → or A / D | Left / right | Stick or D-pad |
| Slide or swim sprint | Hold Space, ↑ or W | Hold Slide / Sprint | Hold RT |
| Tuck | Tap ↓, S, X or Shift | Tap Tuck | A |
| Pause | P or Esc | Pause | Start |
| How to play | H | ? | X |
| Reduce motion | C | In pause menu | Y |
| Sound / fullscreen | M / F | Speaker / expand | — |

The hatchlings scramble automatically. Charge a slide on descents and on wet sand, then release with at least a quarter of the meter for a burst on the flat. In the water, hold the same control to sprint and release to recover. Pearls replenish charge and shell shield. Watch the approaching bird shadow. A well-timed tuck costs 20 shield and lasts 0.84 seconds. You can also hide under a pail or a driftwood arch. Steer away from torchlight.

Green gets a one-bump helmet. Leatherback can barge through crabs. Hawksbill takes tight turns. Olive Ridley sprints on sand. Albino ignores the pull of lamps and attracts extra gull attention.

## 繁體中文

選擇小海龜後按 Enter 出發，與其他 31 隻小海龜一起衝向大海。海龜會自動前進。按 ← → 轉向，下坡或進入濕沙區時按住空白鍵滑行，蓄力超過四分之一後放開即可加速。入海後按住空白鍵衝刺，放開恢復。撿珍珠補充防禦與蓄力。避開火把的吸引力，留意海鷗的影子，在牠俯衝前按 ↓ 縮殼，或鑽入桶子和漂流木下方。黎明前第一個游過浮標終點線就贏了。

## Build and check

Use Node.js 22 or newer. Building requires no package installation.

~~~sh
node tools/pack.cjs
node --test tests/*.test.cjs
~~~

The browser test uses Chrome and playwright-core 1.56.1 as a development dependency. Run `node tests/browser.cjs` after building. Tests cover desktop and portrait input, a full race with each hatchling, equipment perks, timing, obstacle interactions, accessibility preferences, controller input and offline packaging.

## Production notes

The race runs at a fixed 60 Hz simulation step. All 32 racers share movement, interaction and collision rules. The course is 784 game metres, with open water from 680 m. The scale and behavior are arcade inventions. Audio unlocks on interaction. Best time, language, sound and motion preferences stay local if browser storage is available.

The five original articulated hatchlings use a six-link rig with species-specific procedural texture atlases. Real-time geometry, a moonlit beach shader, moving foam, geometric trails, projected shadows and animated wildlife form the chase scene. **Moonlit Shuffle** and the effects are synthesized using Web Audio. The title, nest background and distant seascape were made with OpenAI image generation. No remote assets, analytics or runtime dependencies.

Three.js r128 (MIT), Barlow Condensed and Space Grotesk (SIL OFL) are included under `vendor/` with their licenses. The same licenses are embedded in the single-file build.
