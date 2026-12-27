import { formatRupees } from './money';

export type Friend = { id: number; name: string };
export type Expense = { id: number; friendId: number; amount: number; purpose: string };
export type Payment = { from: number; to: number; amount: number };

type Balance = { friendId: number; amount: number };

/** Above this many people with an open balance, finding the fewest payments takes too long. */
const MOST_PEOPLE_FOR_EXACT_ANSWER = 14;

export function totalSpent(expenses: Pick<Expense, 'amount'>[]): number {
  return expenses.reduce((sum, expense) => sum + expense.amount, 0);
}

/** Whole rupees for `people` persons. They add up to `total`, and no two differ by more than Rs 1. */
export function fairShares(total: number, people: number): number[] {
  const base = Math.floor(total / people);
  const extra = total % people;
  return Array.from({ length: people }, (_, index) => base + (index < extra ? 1 : 0));
}

/** What each friend paid minus their share. Above zero: gets money back. They always add up to zero. */
function balancesOf(friends: Friend[], expenses: Expense[]): Balance[] {
  const shares = fairShares(totalSpent(expenses), friends.length);
  return friends.map((friend, index) => ({
    friendId: friend.id,
    amount: totalSpent(expenses.filter((expense) => expense.friendId === friend.id)) - shares[index]!,
  }));
}

/**
 * Splits people into as many groups as possible whose balances add up to zero.
 * A group of n people can settle with n - 1 payments, so more groups means fewer payments.
 *
 * Every set of people is a number with one bit for each person. `most[set]` is the best count of
 * zero groups when people leave the set one at a time.
 */
function splitIntoZeroGroups(open: Balance[]): Balance[][] {
  const everyone = (1 << open.length) - 1;
  const sum = new Array<number>(everyone + 1).fill(0);
  const most = new Array<number>(everyone + 1).fill(0);
  const lastToLeave = new Array<number>(everyone + 1).fill(0);

  for (let set = 1; set <= everyone; set++) {
    let best = -1;
    for (let person = 0; person < open.length; person++) {
      if (!(set & (1 << person))) continue;
      const without = set & ~(1 << person);
      sum[set] = sum[without]! + open[person]!.amount;
      if (most[without]! > best) {
        best = most[without]!;
        lastToLeave[set] = person;
      }
    }
    most[set] = best + (sum[set] === 0 ? 1 : 0);
  }

  // Walk back from everyone. Each time the rest adds up to zero, a group is complete.
  const groups: Balance[][] = [];
  let group: Balance[] = [];
  for (let set = everyone; set !== 0; ) {
    const person = lastToLeave[set]!;
    group.push(open[person]!);
    set &= ~(1 << person);
    if (sum[set] === 0) {
      groups.push(group);
      group = [];
    }
  }
  return groups;
}

/** The person who owes most pays the person who is owed most, until everyone is even. */
function settleGroup(group: Balance[]): Payment[] {
  const open = group.map((balance) => ({ ...balance }));
  const payments: Payment[] = [];
  for (;;) {
    open.sort((a, b) => a.amount - b.amount);
    const debtor = open[0]!;
    const receiver = open[open.length - 1]!;
    const amount = Math.min(-debtor.amount, receiver.amount);
    if (amount <= 0) return payments;
    debtor.amount += amount;
    receiver.amount -= amount;
    payments.push({ from: debtor.friendId, to: receiver.friendId, amount });
  }
}

/** Who pays whom, with as few payments as possible. The largest payment comes first. */
export function settle(friends: Friend[], expenses: Expense[]): Payment[] {
  if (friends.length === 0) return [];
  const open = balancesOf(friends, expenses).filter((balance) => balance.amount !== 0);
  if (open.length === 0) return [];
  const groups = open.length <= MOST_PEOPLE_FOR_EXACT_ANSWER ? splitIntoZeroGroups(open) : [open];
  return groups.flatMap(settleGroup).sort((a, b) => b.amount - a.amount);
}

/** The result as a message for the group chat. */
export function resultMessage(friends: Friend[], expenses: Expense[]): string {
  const name = (id: number) => friends.find((friend) => friend.id === id)?.name ?? '';
  const total = totalSpent(expenses);
  const payments = settle(friends, expenses);
  const lines = payments.map((payment) => `- ${name(payment.from)} pays ${name(payment.to)} ${formatRupees(payment.amount)}`);
  return [
    `Dawat total: ${formatRupees(total)} for ${friends.length} friends, ${formatRupees(total / friends.length)} each.`,
    ...(lines.length > 0 ? lines : ['Everyone is even.']),
  ].join('\n');
}
