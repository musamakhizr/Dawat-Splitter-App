import type { Day } from '../kit/logic/calendar';
import { formatRupees } from './money';
import { settle, splitByWeight, type Payment } from './settle';

export type Friend = { id: number; name: string };
/** `heads`: how many people this friend pays for, for example the whole family. */
export type Guest = { friendId: number; name: string; heads: number };
/** `leftOut`: guests who do not share this cost. */
export type Cost = { id: number; friendId: number; amount: number; purpose: string; leftOut: number[] };
export type DonePayment = Payment & { id: number; paidOn: Day };
export type Dawat = { id: number; name: string; heldOn: Day; guests: Guest[]; costs: Cost[]; payments: DonePayment[] };

export const MOST_HEADS = 20;

export function totalSpent(costs: Pick<Cost, 'amount'>[]): number {
  return costs.reduce((sum, cost) => sum + cost.amount, 0);
}

export function headsOf(guests: Pick<Guest, 'heads'>[]): number {
  return guests.reduce((sum, guest) => sum + guest.heads, 0);
}

export function nameOf(dawat: Dawat, friendId: number): string {
  return dawat.guests.find((guest) => guest.friendId === friendId)?.name ?? '';
}

/** Who shares a cost. If nobody is left, everybody does: money never disappears. */
export function sharersOf(dawat: Dawat, cost: Pick<Cost, 'leftOut'>): Guest[] {
  const sharers = dawat.guests.filter((guest) => !cost.leftOut.includes(guest.friendId));
  return sharers.length ? sharers : dawat.guests;
}

export type Person = Guest & {
  paid: number;
  /** What this guest has to carry in the end. */
  share: number;
  /** Above zero: still gets money. Below zero: still has to pay. */
  open: number;
};

/**
 * One row for each guest. The exact shares of all costs are added first and rounded once at the end,
 * so nobody is off by a rupee or more, however many costs there are.
 */
export function peopleOf(dawat: Dawat): Person[] {
  const exact = dawat.guests.map((guest) =>
    dawat.costs.reduce((sum, cost) => {
      const sharers = sharersOf(dawat, cost);
      return sharers.includes(guest) ? sum + (cost.amount * guest.heads) / headsOf(sharers) : sum;
    }, 0),
  );
  const shares = splitByWeight(totalSpent(dawat.costs), exact);
  return dawat.guests.map((guest, index) => {
    const paid = totalSpent(dawat.costs.filter((cost) => cost.friendId === guest.friendId));
    const sent = totalSpent(dawat.payments.filter((payment) => payment.from === guest.friendId));
    const received = totalSpent(dawat.payments.filter((payment) => payment.to === guest.friendId));
    return { ...guest, paid, share: shares[index]!, open: paid + sent - received - shares[index]! };
  });
}

/** What still has to be paid, with as few payments as possible. */
export function openPayments(dawat: Dawat): Payment[] {
  return settle(peopleOf(dawat).map(({ friendId, open }) => ({ personId: friendId, amount: open })));
}

/** The same for each head, or null when some do not share everything. */
export function perHead(dawat: Dawat): number | null {
  const heads = headsOf(dawat.guests);
  return heads > 0 && dawat.costs.every((cost) => cost.leftOut.length === 0) ? totalSpent(dawat.costs) / heads : null;
}

export type State = 'new' | 'open' | 'even';

export function stateOf(dawat: Dawat): State {
  if (dawat.costs.length === 0) return 'new';
  return openPayments(dawat).length ? 'open' : 'even';
}

/** Dawats with open payments first, then the latest day. */
export function sortDawats(dawats: Dawat[]): Dawat[] {
  const isOpen = (dawat: Dawat) => (stateOf(dawat) === 'even' ? 1 : 0);
  return [...dawats].sort((a, b) => isOpen(a) - isOpen(b) || b.heldOn.localeCompare(a.heldOn) || b.id - a.id);
}

/** Finds a dawat by its name, a guest or a cost. */
export function findDawats(dawats: Dawat[], search: string): Dawat[] {
  const words = search.trim().toLowerCase();
  return dawats.filter(({ name, guests, costs }) => [name, ...guests.map((guest) => guest.name), ...costs.map((cost) => cost.purpose)].some((text) => text.toLowerCase().includes(words)));
}

/** Money or a payment hangs on this guest, so they cannot leave the dawat. */
export function isInvolved(dawat: Dawat, friendId: number): boolean {
  return dawat.costs.some((cost) => cost.friendId === friendId) || dawat.payments.some(({ from, to }) => from === friendId || to === friendId);
}

export type FriendSummary = { friend: Friend; dawats: { dawat: Dawat; person: Person }[]; open: number };

/** What each friend still gets or owes in all dawats together. The largest open sum and the latest dawat come first. */
export function friendSummaries(friends: Friend[], dawats: Dawat[]): FriendSummary[] {
  const all = [...dawats].sort((a, b) => b.heldOn.localeCompare(a.heldOn)).map((dawat) => ({ dawat, people: peopleOf(dawat) }));
  return friends
    .map((friend) => {
      const own = all.flatMap(({ dawat, people }) => {
        const person = people.find(({ friendId }) => friendId === friend.id);
        return person ? [{ dawat, person }] : [];
      });
      return { friend, dawats: own, open: own.reduce((sum, { person }) => sum + person.open, 0) };
    })
    .sort((a, b) => Math.abs(b.open) - Math.abs(a.open) || a.friend.name.localeCompare(b.friend.name));
}

export type DawatDraft = { name: string; heldOn: Day; guests: Omit<Guest, 'friendId'>[] };

export function dawatProblem(draft: DawatDraft): { field: 'name' | 'guests'; text: string } | null {
  if (!draft.name) return { field: 'name', text: 'Please write a name for the dawat.' };
  if (draft.guests.length < 2) return { field: 'guests', text: 'Please choose at least two people.' };
  return null;
}

export function costProblem(cost: Omit<Cost, 'id'>, guests: Guest[]): { field: 'amount' | 'purpose' | 'sharers'; text: string } | null {
  if (!cost.purpose) return { field: 'purpose', text: 'Please write what it was for.' };
  if (!(cost.amount > 0)) return { field: 'amount', text: 'Please write an amount.' };
  if (guests.every((guest) => cost.leftOut.includes(guest.friendId))) return { field: 'sharers', text: 'Somebody has to share this cost.' };
  return null;
}

/** The result as a message for the group chat. */
export function resultMessage(dawat: Dawat): string {
  const total = totalSpent(dawat.costs);
  const heads = headsOf(dawat.guests);
  const each = perHead(dawat);
  const lines = openPayments(dawat).map((payment) => `- ${nameOf(dawat, payment.from)} pays ${nameOf(dawat, payment.to)} ${formatRupees(payment.amount)}`);
  return [
    `${dawat.name}: ${formatRupees(total)} for ${heads} ${heads === 1 ? 'person' : 'people'}${each === null ? '' : `, ${formatRupees(each)} each`}.`,
    ...(lines.length > 0 ? lines : ['Everyone is even.']),
  ].join('\n');
}

/** A friendly message to one person. */
export function askMessage(dawat: Dawat, payment: Payment): string {
  return `Salam ${nameOf(dawat, payment.from)}! For “${dawat.name}” please send ${formatRupees(payment.amount)} to ${nameOf(dawat, payment.to)}. Thank you!`;
}
