import { fairShares, resultMessage, settle, totalSpent, type Expense, type Friend } from '../dawat';

const friends: Friend[] = ['Ali', 'Sara', 'Omar', 'Hina'].map((name, index) => ({ id: index + 1, name }));
const paid = (...amounts: number[]): Expense[] =>
  amounts.flatMap((amount, index) => (amount ? [{ id: index + 1, friendId: index + 1, amount, purpose: 'Food' }] : []));

/** What each friend has really spent after the payments. */
function spentAfter(people: Friend[], expenses: Expense[]): number[] {
  const payments = settle(people, expenses);
  return people.map(
    ({ id }) =>
      totalSpent(expenses.filter((expense) => expense.friendId === id)) +
      totalSpent(payments.filter((payment) => payment.from === id)) -
      totalSpent(payments.filter((payment) => payment.to === id)),
  );
}

test('splits the example dawat', () => {
  expect(settle(friends, paid(9600, 2400, 4000))).toEqual([
    { from: 4, to: 1, amount: 4000 },
    { from: 2, to: 1, amount: 1600 },
  ]);
});

test('nobody pays when there is nothing to split', () => {
  expect(settle(friends, [])).toEqual([]);
  expect(settle([], [])).toEqual([]);
  expect(settle(friends, paid(500, 500, 500, 500))).toEqual([]);
});

test('shares are whole rupees and differ by one rupee at most', () => {
  expect(fairShares(20001, 4)).toEqual([5001, 5000, 5000, 5000]);
  expect(fairShares(2, 4)).toEqual([1, 1, 0, 0]);
});

test('an uneven total is off by one rupee at most', () => {
  const spent = spentAfter(friends, paid(9600, 2400, 4000, 4001));
  expect(spent.reduce((a, b) => a + b)).toBe(20001);
  expect(Math.max(...spent) - Math.min(...spent)).toBeLessThanOrEqual(1);
});

test('finds the fewest payments, also where "largest debt pays first" would need four', () => {
  // Balances: +4, +3, -3, -2, -2. The pair (+3, -3) settles alone, so three payments are enough.
  const five = [...friends, { id: 5, name: 'Bilal' }];
  expect(settle(five, paid(14, 13, 7, 8, 8))).toHaveLength(3);
});

test('random dawats: everybody ends even, within n - 1 payments', () => {
  let seed = 7;
  const random = (limit: number) => (seed = (seed * 48271) % 2147483647) % limit;
  for (let round = 0; round < 300; round++) {
    const people = friends.concat(friends.map(({ id, name }) => ({ id: id + 4, name: `${name} 2` }))).slice(0, 2 + random(7));
    const expenses = paid(...people.map(() => (random(3) === 0 ? 0 : random(10000))));
    const spent = spentAfter(people, expenses);
    expect(Math.max(...spent) - Math.min(...spent)).toBeLessThanOrEqual(1);
    expect(settle(people, expenses).length).toBeLessThan(people.length);
  }
});

test('the largest group for the exact answer is still quick', () => {
  const many = Array.from({ length: 14 }, (_, index) => ({ id: index + 1, name: `F${index + 1}` }));
  const started = performance.now();
  settle(many, paid(...many.map((_, index) => index * 137 + 1)));
  expect(performance.now() - started).toBeLessThan(1000);
});

test('the message has the total, the share and every payment', () => {
  const message = resultMessage(friends, paid(9600, 2400, 4000));
  expect(message).toBe('Dawat total: Rs 16,000 for 4 friends, Rs 4,000 each.\n- Hina pays Ali Rs 4,000\n- Sara pays Ali Rs 1,600');
});
