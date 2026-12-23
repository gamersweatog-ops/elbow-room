# Elbow Room

100+ offline games for 1 to 4 players on one phone, with AI bots for empty seats.

## Get the app

Every push to `main` builds the app on a Mac and puts the result on the [`builds`](../../tree/builds) branch: `ElbowRoom.ipa`, plus screenshots from a simulated iPhone. The .ipa is unsigned, so install it with a tool that signs it with your Apple ID, such as Sideloadly.

## Change something

| What | Where |
| --- | --- |
| Games | `src/` (`g_*.js` and `boards*.js`), then run `python3 build.py` |
| App name, AdMob app ID | `ios/Info.plist` |
| AdMob banner and rewarded units | top of `ios/main.m` |
| Bundle ID, version | `project.yml` |

`python3 test/sim.py` plays every game with bots and reports crashes or endless games.

To open it in Xcode: `brew install xcodegen && xcodegen generate`, then open `ElbowRoom.xcodeproj`.

## Ads

Copies installed by hand start on Google's test ads, because tapping your own live ads can get an AdMob account suspended. Settings has a switch for live ads. App Store copies always use the live units. With no internet, promos for other games in the app fill the space.

Fonts: Bagel Fat One and Gabarito, both under the SIL Open Font License (see `fonts/`).
