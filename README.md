# Dawat Splitter

No more “who paid for the biryani?”

<img src="docs/screenshots/dawat.png" width="260" alt="Who pays whom"> 

## What it does

- Keep a list of friends.
- Add who paid, how much and for what.
- Show the total and the share of each person.
- Show who pays whom, with as few payments as possible.
- Use whole rupees, fairly.
- Delete a wrong entry.
- Send the result.
- Start a new dawat with the same friends.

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

React Native and Expo SDK 58, TypeScript, and SQLite on the phone.

## Documents

- [Requirements](docs/REQUIREMENTS.md): who it is for, what it must do and how each point is checked
- [Architecture](docs/ARCHITECTURE.md): how the code is built, and why

## Limits

- Everybody shares every cost. There is no “I did not eat meat”.
- One dawat at a time.
- It was used in a browser. It has not been tried on a real phone yet.

The names and amounts in the app are invented examples.

## License

MIT. You may use, change and share this code, also in paid products, as long as you keep the copyright notice. See [LICENSE](LICENSE).
