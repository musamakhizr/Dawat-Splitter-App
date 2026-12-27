# Dawat Splitter: requirements

Version 1.0, 27 December 2026

## 1. Purpose

**Problem.** Several people paid for different things. Sorting it out takes a long chat, and money goes back and forth more often than needed.

**Users.** Friends after a dawat or a trip, and people who share a flat.

**Goal.** One list of payments, as short as possible, that everyone believes.

## 2. User stories

- As the one who paid I get my money back without asking three times.
- As a guest I see one amount and one name.
- As the organiser I send the result to the group with one tap.

## 3. Functional requirements

| No. | The app must | It is right when | Checked by |
|---|---|---|---|
| FR-1 | Keep a list of friends. | A name can be there once. A friend who has paid for something cannot be removed. | Browser check |
| FR-2 | Add who paid, how much and for what. | All three are needed. | Browser check |
| FR-3 | Show the total and the share of each person. | Rs 16,000 for four friends is Rs 4,000 each. | Unit test and browser check |
| FR-4 | Show who pays whom, with as few payments as possible. | The example needs two payments. A harder test case needs three, where the usual simple method needs four. | Unit test and browser check |
| FR-5 | Use whole rupees, fairly. | Rs 20,001 for four: nobody is off by more than Rs 1. Checked with 300 random dawats. | Unit test |
| FR-6 | Delete a wrong entry. | All sums change at once. | Browser check |
| FR-7 | Send the result. | WhatsApp opens with the total, the share and every payment. | Unit test for the text; browser check for the link. Not checked with WhatsApp on a phone yet |
| FR-8 | Start a new dawat with the same friends. | It needs two taps within four seconds. | Browser check |

“Unit test” means the tests in this repository. “Browser check” means a script that used the web version like a person. None of the points has been checked on a real phone yet.

## 4. Rules

- Everybody pays the same share.
- If the total does not divide evenly, the first friends in the list pay Rs 1 more.
- After all payments, everybody has spent their share exactly.

## 5. Data

| Table | Content |
|---|---|
| friends | id, name (unique, capitals do not matter) |
| expenses | id, friend_id, amount (above 0), purpose |

The first start adds a few invented examples, so the screen is not empty.

## 6. Quality requirements

| Topic | Requirement |
|---|---|
| Offline | Everything works without internet. Only WhatsApp itself needs it. |
| Data | The data stays on the phone. The app sends nothing anywhere by itself. |
| Safe saving | Changes are saved one after another, in the order they were made. If saving fails, a red message says so. |
| Small screens | Works from 360 points wide, without scrolling sideways. |
| Accessibility | Every button and field has a spoken name. State is never shown by colour alone where a mistake would matter. |
| Language | Short, plain English. Amounts in rupees. |
| Platforms | Android 7 or newer, iOS 16.4 or newer, and current browsers. |

## 7. Not part of version 1

- Shares that are not equal, such as children paying half
- Several dawats at once
- Marking a payment as done

## 8. Known limits

- Everybody shares every cost. There is no “I did not eat meat”.
- One dawat at a time.
