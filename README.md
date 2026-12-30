# Slingshot

A little figure on every page of Pi Roam: pull it back like a slingshot, aim along the dotted curve, let go, and it
clicks what it hits. Choose an AI symbol, a dolphin, a banana, a mouse or a blackbird. A plugin for Pi Roam, in English and German.

![A dolphin pulled back, its dotted curve ending at the message field, which has a glowing frame](docs/slingshot.png)

## Install

In Pi Roam on the Plugins page › **Add plugin**, or in a terminal:

```sh
pi-roam plugin install git:github.com/jeamy/pi-roam-slingshot
```

The figure then floats on every page. Reload pages that were already open if it doesn't show.

A plugin's code runs in your Pi's pages with your rights: only install what you trust.

## Use it

- **Shoot:** pull the figure away from where you want to go. A frame shows what it would click. Let go, and it flies
  there and clicks. A text field gets the cursor. A near miss of up to 24 pixels still hits.
- **Near the window's edge** there is no room to pull back: drag straight to the target instead.
- **Cancel:** press Esc, or let go close to where the figure rests.
- **Choose a figure or turn it off:** open the menu under the spark in the title bar.
- **Move it:** click the figure, then drag it while its dashed ring shows. Shift and drag moves it at once.

Your browser remembers the figure and its place. If your system asks for reduced motion, the figure skips the flight.

## What it won't click

Controls whose label says delete, remove, archive, sign out, push and the like, in English or German, get a red frame and
are not clicked. **This goes by the label only:** a risky control with another label, or in another language, is clicked.
So is Send.

If the page changes during the flight and something else lies at the target, nothing is clicked.

## In the Browser pane

With the [Browser plugin](https://www.npmjs.com/package/@howaboua/pi-roam-browser), the figure also clicks the web page
in its pane, at the crosshair, while you may control that page.

**There is no protection there.** The pane is a picture of the page, so the figure can't tell a delete or buy button from
any other, and shows no frame around it.

## Limits

- It can't click inside embedded pages, such as widgets.
- An open menu may close when you grab the figure.
- Touch is supported but hasn't been tested on a device.

## Develop

```sh
npm install --ignore-scripts
npm run format
npm run check
npm test
npm run test:page
```

This needs Node 26.15.1 or newer. `npm test` and `npm run test:page` also need Chrome or Chromium (`CHROMIUM_BIN` names
one they don't find by themselves).

## License

[MIT](LICENSE). The dolphin, banana, mouse and blackbird are from [Noto Emoji](https://github.com/googlefonts/noto-emoji) by Google,
under the [Apache License 2.0](figures/LICENSE); the blackbird is recoloured.
