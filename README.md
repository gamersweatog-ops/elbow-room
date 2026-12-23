# Elbow Room

163 offline games for 1 to 4 players on one phone, with AI bots for empty seats. The arcade classics (one-button ragdoll basketball, a neon downhill ball run, brick breaking and more) are original versions with their own names and art.

## Get the app

Every push to `main` builds the app on a Mac and puts the result on the [`builds`](../../tree/builds) branch: `ElbowRoom.ipa`, plus screenshots from a simulated iPhone. The .ipa is unsigned, so install it with a tool that signs it with your Apple ID, such as Sideloadly.

## Change something

| What | Where |
| --- | --- |
| Games | `src/` (`g_*.js` and `boards*.js`), then run `python3 build.py` |
| What each big button says | `b:` or `keys:` in a game, or `src/g_zkeys.js` |
| App name, AdMob app ID | `ios/Info.plist` |
| AdMob banner and rewarded units | top of `ios/main.m` |
| Bundle ID, version | `project.yml` |

`python3 test/sim.py` plays every game with bots and reports crashes or endless games. `python3 test/touch.py` presses every kind of button with real touch events.

To open it in Xcode: `brew install xcodegen && xcodegen generate`, then open `ElbowRoom.xcodeproj`.

## Ads

Google sends no real ads to an iPhone app until it is listed in the App Store, so copies installed by hand show Google's test ads. App Store copies use the units at the top of `ios/main.m`.

When Google has no video, or can't be reached, "Watch ad" plays a short promo for another game instead and still gives the reward. Settings shows what Google last answered.

Fonts: Bagel Fat One and Gabarito, both under the SIL Open Font License (see `fonts/`).
