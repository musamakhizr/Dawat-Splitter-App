# Dawat Splitter: architecture

## Overview

One app on one phone. There is no server.

```
mobile/
  src/app/           the pages and tabs (Expo Router), one short file for each address
  src/brand.ts       name and colours of the app
  src/store.ts       the data for all screens, and one queue for changes
  src/domain/        shares, open payments and messages: plain functions with tests
  src/data/          reads and writes the database
  src/features/      the screens and their parts
  src/kit/           colours, motion and components, the same in all my apps
```

The parts depend on each other in one direction:

```
features  ->  data  ->  domain
```

`domain` knows nothing about screens, storage or React. So the sums can be tested in milliseconds, and the look can change without touching a rule.

## Decisions

### The fewest payments are really found, not guessed

The usual method lets the largest debt pay first. It is quick, but sometimes needs one payment too many. The app first looks for groups that can settle among themselves: every such group saves one payment.

### An exact answer for up to 14 people with open amounts

The work doubles with every person. Above 14 the app uses the simple method: still correct and never more than n − 1 payments, but perhaps not the fewest.

### Round once, at the end

Rounding each cost would let the same person pay an extra rupee again and again. The app adds the exact shares of all costs first and rounds the sums, so nobody is off by a rupee or more.

### A cost remembers who does not share it

Most costs are for everybody. When somebody arrives late and is added, they share all of these at once, and nothing has to be changed.

### A payment is saved, the open list is worked out

“Paid” saves who gave how much to whom. What is still open follows from costs and payments. So a cost that was forgotten can be added at any time.

### The database refuses to remove a guest who has paid

Otherwise money would disappear from the total. The payer of a cost must be a guest of the same dawat: a foreign key over both columns sees to that.

### “Start” keeps what version 1 has saved

Version 1 knew one dawat without a name. It becomes “My dawat”. “Start” on the welcome pages deletes only when a flag says that the app holds the invented examples of a new installation.

### SQLite on the phone, and a queue for writes

The database enforces its own limits with CHECK and UNIQUE, so wrong data cannot get in. The tests of `src/data` run the same SQL on a real SQLite database in memory, also the step from version 1. The store runs one change after another. If one fails, a message says so and the screen shows what is really saved.

### One kit for all screens

`src/kit` has the colours, motion, buttons, sheets, charts, the welcome pages and the settings. It is developed in a project of its own and copied into the app, so this repository works alone. Nothing in the kit knows this app: colours come from `src/brand.ts`. Every pair of text and background colour is tested for a contrast of 4.5 to 1, in the light and the dark theme.

### Motion explains, it does not decorate

A sheet follows the finger, a new row fades in, a bar grows to its value. Movement runs on the UI thread with Reanimated and takes about a quarter of a second. When the phone asks for less motion, there is less motion.

### A backup is a plain file

The settings can save all tables as one JSON file and bring them back. The file names the app and the version of the database. A file of another app or of a newer version is refused before anything is changed, and restoring is one transaction: everything or nothing.

## Changing the database

Add a new entry to `MIGRATIONS` in `src/data/database.ts`. Never edit an entry that people already have on their phones. The app runs the missing ones at the next start, each in one transaction.
