import { askMessage, costProblem, dawatProblem, findDawats, friendSummaries, isInvolved, openPayments, peopleOf, perHead, resultMessage, sortDawats, stateOf, totalSpent, type Cost, type Dawat, type Guest } from '../dawat';

const guests = (...names: string[]): Guest[] => names.map((name, index) => ({ friendId: index + 1, name, heads: 1 }));
const four = guests('Ali', 'Sara', 'Omar', 'Hina');
const paid = (...amounts: number[]): Cost[] =>
  amounts.flatMap((amount, index) => (amount ? [{ id: index + 1, friendId: index + 1, amount, purpose: 'Food', leftOut: [] }] : []));
const dawat = (costs: Cost[], people = four, rest: Partial<Dawat> = {}): Dawat => ({ id: 1, name: 'Eid dinner', heldOn: '2027-01-04', guests: people, costs, payments: [], ...rest });

/** What each guest has really spent after the payments that are still open. */
function spentAfter(one: Dawat): number[] {
  const payments = openPayments(one);
  return one.guests.map(
    ({ friendId }) =>
      totalSpent(one.costs.filter((cost) => cost.friendId === friendId)) +
      totalSpent(payments.filter((payment) => payment.from === friendId)) -
      totalSpent(payments.filter((payment) => payment.to === friendId)),
  );
}

test('splits the example dawat', () => {
  expect(openPayments(dawat(paid(9600, 2400, 4000)))).toEqual([
    { from: 4, to: 1, amount: 4000 },
    { from: 2, to: 1, amount: 1600 },
  ]);
});

test('nobody pays when there is nothing to split', () => {
  expect(openPayments(dawat([]))).toEqual([]);
  expect(openPayments(dawat([], []))).toEqual([]);
  expect(openPayments(dawat(paid(500, 500, 500, 500)))).toEqual([]);
});

test('an uneven total is off by one rupee at most, and the first in the list pays it', () => {
  expect(spentAfter(dawat(paid(9600, 2400, 4000, 4001)))).toEqual([5001, 5000, 5000, 5000]);
});

test('finds the fewest payments, also where "largest debt pays first" would need four', () => {
  // Balances: +4, +3, -3, -2, -2. The pair (+3, -3) settles alone, so three payments are enough.
  expect(openPayments(dawat(paid(14, 13, 7, 8, 8), guests('Ali', 'Sara', 'Omar', 'Hina', 'Bilal')))).toHaveLength(3);
});

test('a family of three pays three shares', () => {
  const people = [four[0]!, { ...four[1]!, heads: 3 }];
  expect(peopleOf(dawat(paid(8000), people)).map(({ share }) => share)).toEqual([2000, 6000]);
  expect(perHead(dawat(paid(8000), people))).toBe(2000);
});

test('who is left out of a cost does not pay for it', () => {
  const costs: Cost[] = [
    { id: 1, friendId: 1, amount: 4000, purpose: 'Biryani', leftOut: [] },
    { id: 2, friendId: 2, amount: 900, purpose: 'Steak', leftOut: [4] },
  ];
  expect(peopleOf(dawat(costs)).map(({ share }) => share)).toEqual([1300, 1300, 1300, 1000]);
  expect(perHead(dawat(costs))).toBeNull();
});

test('if all are left out, all share: money never disappears', () => {
  const people = peopleOf(dawat([{ id: 1, friendId: 1, amount: 400, purpose: 'Taxi', leftOut: [1, 2, 3, 4] }]));
  expect(people.map(({ share }) => share)).toEqual([100, 100, 100, 100]);
});

test('random dawats: shares add up, are at most one rupee off, and everybody ends even within n - 1 payments', () => {
  let seed = 7;
  const random = (limit: number) => (seed = (seed * 48271) % 2147483647) % limit;
  for (let round = 0; round < 300; round++) {
    const people = Array.from({ length: 2 + random(7) }, (_, index) => ({ friendId: index + 1, name: `F${index}`, heads: 1 + random(3) }));
    const costs = Array.from({ length: 1 + random(6) }, (_, index) => ({
      id: index,
      friendId: 1 + random(people.length),
      amount: 1 + random(10000),
      purpose: 'Food',
      leftOut: people.filter(() => random(4) === 0).map(({ friendId }) => friendId),
    }));
    const one = dawat(costs, people);
    const shares = peopleOf(one).map(({ share }) => share);
    expect(shares.reduce((a, b) => a + b, 0)).toBe(totalSpent(costs));
    const exact = people.map((guest) =>
      costs.reduce((sum, cost) => {
        const left = people.filter(({ friendId }) => !cost.leftOut.includes(friendId));
        const sharers = left.length ? left : people;
        return sharers.includes(guest) ? sum + (cost.amount * guest.heads) / sharers.reduce((a, b) => a + b.heads, 0) : sum;
      }, 0),
    );
    shares.forEach((share, index) => expect(Math.abs(share - exact[index]!)).toBeLessThan(1));
    expect(spentAfter(one)).toEqual(shares);
    expect(openPayments(one).length).toBeLessThan(people.length);
  }
});

test('the largest group for the exact answer is still quick', () => {
  const many = guests(...Array.from({ length: 14 }, (_, index) => `F${index}`));
  const started = performance.now();
  openPayments(dawat(paid(...many.map((_, index) => index * 137 + 1)), many));
  expect(performance.now() - started).toBeLessThan(1000);
});

test('a payment that is done is not asked for again', () => {
  const costs = paid(9600, 2400, 4000);
  const half = dawat(costs, four, { payments: [{ id: 1, from: 4, to: 1, amount: 4000, paidOn: '2027-01-05' }] });
  expect(openPayments(half)).toEqual([{ from: 2, to: 1, amount: 1600 }]);
  expect(stateOf(half)).toBe('open');
  const all = { ...half, payments: [...half.payments, { id: 2, from: 2, to: 1, amount: 1600, paidOn: '2027-01-05' }] };
  expect(stateOf(all)).toBe('even');
  expect(stateOf(dawat([]))).toBe('new');
});

test('open dawats come first, then the latest day', () => {
  const list = [dawat(paid(500, 500, 500, 500), four, { id: 1, heldOn: '2027-01-09' }), dawat(paid(100), four, { id: 2, heldOn: '2027-01-01' }), dawat([], four, { id: 3, heldOn: '2027-01-02' })];
  expect(sortDawats(list).map(({ id }) => id)).toEqual([3, 2, 1]);
});

test('finds a dawat by name, guest or cost', () => {
  const list = [dawat(paid(100))];
  expect(['eid', ' HINA', 'food', ''].map((words) => findDawats(list, words).length)).toEqual([1, 1, 1, 1]);
  expect(findDawats(list, 'picnic')).toEqual([]);
});

test('who has paid for something, or is part of a payment, cannot leave', () => {
  const one = dawat(paid(100), four, { payments: [{ id: 1, from: 3, to: 1, amount: 25, paidOn: '2027-01-05' }] });
  expect(four.map(({ friendId }) => isInvolved(one, friendId))).toEqual([true, false, true, false]);
});

test('the open sums of a friend in all dawats are added', () => {
  const list = [dawat(paid(400)), dawat(paid(0, 200), four.slice(0, 2), { id: 2 })];
  const friends = four.map(({ friendId, name }) => ({ id: friendId, name }));
  expect(friendSummaries([...friends, { id: 9, name: 'Zara' }], list).map(({ friend, open, dawats }) => [friend.name, open, dawats.length])).toEqual([
    ['Ali', 200, 2],
    ['Hina', -100, 1],
    ['Omar', -100, 1],
    ['Sara', 0, 2],
    ['Zara', 0, 0],
  ]);
});

test('the forms say what is missing', () => {
  expect(dawatProblem({ name: '', heldOn: '2027-01-04', guests: four })?.field).toBe('name');
  expect(dawatProblem({ name: 'Eid', heldOn: '2027-01-04', guests: four.slice(0, 1) })?.field).toBe('guests');
  expect(dawatProblem({ name: 'Eid', heldOn: '2027-01-04', guests: four })).toBeNull();
  const cost = { friendId: 1, amount: 100, purpose: 'Naan', leftOut: [] };
  expect(costProblem({ ...cost, purpose: '' }, four)?.field).toBe('purpose');
  expect(costProblem({ ...cost, amount: 0 }, four)?.field).toBe('amount');
  expect(costProblem({ ...cost, leftOut: [1, 2, 3, 4] }, four)?.field).toBe('sharers');
  expect(costProblem(cost, four)).toBeNull();
});

test('the message has the total, the share and every payment', () => {
  const one = dawat(paid(9600, 2400, 4000));
  expect(resultMessage(one)).toBe('Eid dinner: Rs 16,000 for 4 people, Rs 4,000 each.\n- Hina pays Ali Rs 4,000\n- Sara pays Ali Rs 1,600');
  expect(askMessage(one, { from: 4, to: 1, amount: 4000 })).toBe('Salam Hina! For “Eid dinner” please send Rs 4,000 to Ali. Thank you!');
});
