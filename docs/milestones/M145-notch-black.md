# M145: the notch and Home in pure black, built like the best notch apps

The founder, 4 Dec 2026, on a screenshot of Home with Settings open: a pale box behind the panel, bars across the menu bar,
Settings cut off at the bottom, "Evening" at 12:20 AM, and a line of copy nobody could follow. "It does not look polished."
He chose pure black for the open notch panel and Home (like HeyClicky, boring.notch and NotchDrop).

## What the research said (boring.notch, NotchDrop, DynamicNotchKit source)
- One fixed window; only the drawn shape grows, on a spring. Our Home already works this way (M66, homeShape.ts).
- The shape is pure black so it reads as the notch itself growing. Glass, where used, is one layer cut to the same shape.
- Content sits in a fixed area and never gets sliced; it fades in after the shape.

## Root cause
M142 laid macOS's glass under Home and the notch's panel and made the page's black see through when the look is Glass or
Squibby (Squibby is built on Glass). The glass and the page's shape disagreed: the pale box and the menu bar bars.

## Changes
1. Home under the notch and the notch's panel are the notch's black: no see through tint, no body fade, no macOS glass
   under them (shell_traypop.rs: `let glass = false && ...`, `let on = false && ...`; glass.css). Glass stays for the
   menu bar popover.
2. No empty left column in the wide Home when no project is open (card.tsx `side`).
3. What scrolls under the ask box or past Settings' bottom fades into black, never a hard cut (glass.css).
4. The notch's pill: the approved lavender with its glow, no glass layer over it (it showed a doubled edge).
5. Late at night the greeting is a plain "hey" / "Hi", never "Evening" (notchMinimal.ts, glass.ts).
6. The Connections note says what it means.

## Verification
- App unit tests, screen tests and the Rust shell tests pass.
- WebKit lab shots of Home (Now and Settings) and the notch panel.
- On the founder's screen, only after he says he is ready to test: hover, open Home, Settings, close.
