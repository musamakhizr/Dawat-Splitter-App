# Dawat Splitter: requirements

Version 2.0, 28 December 2026

## 1. Purpose

**Problem.** Several people paid for different things. Sorting it out takes a long chat, and money goes back and forth more often than needed.

**Users.** Friends after a dawat or a trip, and people who share a flat.

**Goal.** One list of payments, as short as possible, that everyone believes.

## 2. User stories

- As the one who paid I get my money back without asking three times.
- As a guest I see one amount and one name.
- As the organiser I send the result to the group with one tap, and see later who has paid.
- As a guest who eats no meat I do not pay for it.

## 3. Functional requirements

| No. | The app must | It is right when | Checked by |
|---|---|---|---|
| FR-1 | Keep many dawats with a name, a day and guests. | A name and two guests are needed. The guests of the last dawat are chosen already. | Unit test and browser check |
| FR-2 | Keep a list of friends. | A name can be there once, whatever the capitals. Who has paid for something, or is part of a payment, cannot leave the dawat. The form and the database both refuse it. | Unit test and browser check |
| FR-3 | Add who paid, how much and for what. | All three are needed. | Unit test and browser check |
| FR-4 | Show the total and the share of each person. | Rs 16,000 for four people is Rs 4,000 each. | Unit test and browser check |
| FR-5 | Leave guests out of a cost. | Who had no cake does not pay for it. At least one guest must share. | Unit test and browser check |
| FR-6 | Let a guest pay for several people. | A guest with a family of three carries three shares. | Unit test and browser check |
| FR-7 | Show who pays whom, with as few payments as possible. | The example needs two payments. A harder test case needs three, where the usual simple method needs four. | Unit test and browser check |
| FR-8 | Use whole rupees, fairly. | Nobody is off by Rs 1 or more, however many costs there are. Checked with 300 random dawats. | Unit test |
| FR-9 | Show how the result comes about. | Each guest has a line with the share, what was paid, and what is open. | Unit test and browser check |
| FR-10 | Tick off a payment. | The rest is worked out again. A fast double tap counts once. It can be taken back. | Unit test and browser check |
| FR-11 | Change or delete a cost. | All sums change at once. A deleted cost comes back with Undo, with the same guests. | Browser check |
| FR-12 | Send the result, or ask one person. | WhatsApp opens with the total and every open payment, or with one friendly question. | Unit test for the text; browser check for the link. Not checked with WhatsApp on a phone yet |
| FR-13 | Show each friend in all dawats together. | The open sums are added. The payments can be ticked off there too. | Unit test and browser check |
| FR-14 | Find a dawat by its name, a guest or a cost. | The search field appears from five dawats on. | Unit test |
| FR-15 | Delete a dawat after a question. | Its costs and payments go with it. The friends stay. | Unit test and browser check |
| FR-16 | Welcome a new person, who starts empty or with examples. | “Start” deletes the examples of a new installation, and never the data of somebody who updates from version 1: its dawat becomes the first in the list. | Unit test with a database of version 1, and browser check |
| FR-17 | Save, delete and restore all data. | After deleting and restoring, everything is the same. A backup of another app is refused. | Unit test and browser check |

“Unit test” means the tests in this repository. “Browser check” means a script that used the web version like a person. None of the points has been checked on a real phone yet.

## 4. Rules

- A cost is shared equally by the people who share it. A guest who pays for three people counts three times.
- The exact shares of all costs are added first and rounded once. The rupees that are left go to those who lost most by rounding, then to the first in the list.
- After all payments, everybody has spent their share exactly.
- A payment that is ticked off still counts when a cost is added or changed later. Only the difference is open.

## 5. Data

| Table | Content |
|---|---|
| friends | id, name (unique, capitals do not matter) |
| dawats | id, name, held_on |
| guests | dawat_id, friend_id, heads (1 to 20) |
| costs | id, dawat_id, friend_id, amount (above 0), purpose. The payer must be a guest |
| left_out | cost_id, friend_id: who does not share this cost |
| payments | id, dawat_id, from_id, to_id, amount, paid_on |
| welcome | One row: whether the app holds only the invented examples of a new installation |

The welcome pages offer a few invented dawats to look around. “Start” removes them.

## 6. Quality requirements

| Topic | Requirement |
|---|---|
| Offline | Everything works without internet. Only WhatsApp itself needs it. |
| Data | The data stays on the phone. The app sends nothing anywhere by itself. |
| Safe saving | Changes are saved one after another, in the order they were made. If saving fails, a message says so. |
| Backup | All data can be saved as a file, deleted, and restored. A wrong file changes nothing. |
| Light and dark | Follows the phone, or the choice in the settings. Text has a contrast of at least 4.5 to 1 in both. |
| Motion | Short, and less of it when the phone asks for less motion. |
| Small screens | Works from 360 points wide, without scrolling sideways. |
| Accessibility | Every button and field has a spoken name. State is never shown by colour alone where a mistake would matter. |
| Language | Short, plain English. Amounts in rupees. |
| Platforms | Android 7 or newer, iOS 16.4 or newer, and current browsers. |

## 7. Not part of version 2

- Paying through the app
- Half shares, for example for children
- Payments in parts
- Sharing one dawat between two phones

## 8. Known limits

- A payment is ticked off as a whole. There are no part payments.
- One person enters the costs. The others get the result as a message.
- The backup is a file that the person saves. Nothing is copied to a server automatically.
