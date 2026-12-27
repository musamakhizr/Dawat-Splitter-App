# Dawat Splitter: architecture

## Overview

One app on one phone. There is no server.

```
mobile/
  App.tsx            fonts, database and first screen
  src/domain/        the rules and sums, as plain functions with tests
  src/data/          reads and writes the database
  src/features/      the screens and their parts
  src/ui/            buttons, fields and cards in the look of the app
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

### The database refuses to remove a friend with expenses

Otherwise money would disappear from the total.

### SQLite on the phone, and a queue for writes

The database enforces its own limits with CHECK and UNIQUE, so wrong data cannot get in. `useWriteQueue` runs one write after another and keeps a failure for the screen to show.

### The look is part of the app

The files in `src/ui` are small and belong to this app alone. A shared library would tie projects together that have nothing else in common.

## Changing the database

Add a new entry to `MIGRATIONS` in `src/data/database.ts`. Never edit an entry that people already have on their phones. The app runs the missing ones at the next start, each in one transaction.
