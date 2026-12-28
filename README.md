# Dawat Splitter

No more “who paid for the biryani?”

<img src="docs/screenshots/dawat.png" width="200" alt="Who pays whom"> <img src="docs/screenshots/dawats.png" width="200" alt="All dawats"> <img src="docs/screenshots/cost.png" width="200" alt="A cost that not everybody shares"> <img src="docs/screenshots/sums.png" width="200" alt="The sum for each guest">

<img src="docs/screenshots/welcome.png" width="200" alt="Welcome"> <img src="docs/screenshots/new.png" width="200" alt="A new dawat"> <img src="docs/screenshots/friend.png" width="200" alt="One friend in all dawats"> <img src="docs/screenshots/dawat-dark.png" width="200" alt="A dawat in the dark theme">

## How it works

```mermaid
flowchart TD
    A["Start a dawat with day and guests"] --> B["Add a cost and who paid"]
    B --> C{"Does everybody share it?"}
    C -->|"Yes"| D["Save the cost"]
    C -->|"No"| E["Tap away who does not share"]
    E --> D
    D --> F["Work out the share of each guest"]
    F --> G["Find the fewest payments in whole rupees"]
    G --> H{"Is anything open?"}
    H -->|"No"| I["Everyone is even"]
    H -->|"Yes"| J["Send the result in WhatsApp"]
    H -->|"Yes"| K["Tick off a payment that is done"]
    K --> L["Save the payment"]
    L --> G
```

The exact shares of all costs are added first and rounded once at the end, so nobody is off by a rupee or more.

## What it does

- Keep many dawats, each with its day, guests and costs.
- Add who paid, how much, for what, and who shares it.
- Let a guest pay for a whole family.
- Show who pays whom, with as few payments as possible, in whole rupees.
- Show how the result comes about: share and payments of each guest.
- Tick off a payment that is done, with Undo.
- Send the result to the group, or a friendly question to one person, in WhatsApp.
- Show what each friend still gets or owes in all dawats together.
- Change or delete everything later.
- Save a backup and restore it. Light and dark theme.

**Server:** none, because one person enters the costs, and everyone gets the result as a message.

## Run it

You need [Node.js](https://nodejs.org) 22.13 or newer.

```
cd mobile
npm install
npm start
```

Then press `w` for the browser, or scan the QR code with Expo Go on your phone. The phone and the computer must be in the same Wi-Fi.

## Check it

```
cd mobile
npm run check
```

This runs the type check and the unit tests.

## Built with

React Native and Expo SDK 58, TypeScript, Expo Router, Reanimated, Gesture Handler, and SQLite on the phone.

## Documents

- [Requirements](docs/REQUIREMENTS.md): who it is for, what it must do and how each point is checked
- [Architecture](docs/ARCHITECTURE.md): how the code is built, and why
- [Privacy](docs/PRIVACY.md): what is saved, and where
- [Changes](CHANGELOG.md): what is new in each version

## Limits

- A payment is ticked off as a whole. There are no part payments.
- The data is only on the phone. Save a backup in the settings now and then.
- It was used in a browser. It has not been tried on a real phone yet.

The names and amounts in the app are invented examples.

## License

MIT. You may use, change and share this code, also in paid products, as long as you keep the copyright notice. See [LICENSE](LICENSE).
