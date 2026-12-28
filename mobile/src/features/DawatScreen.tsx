import { useLocalSearchParams, useRouter } from 'expo-router';
import CookingPot from 'lucide-react-native/icons/cooking-pot';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import Pencil from 'lucide-react-native/icons/pencil';
import Receipt from 'lucide-react-native/icons/receipt';
import { useState } from 'react';
import { View } from 'react-native';

import * as repository from '../data/dawatRepository';
import { headsOf, nameOf, openPayments, peopleOf, perHead, resultMessage, sharersOf, stateOf, totalSpent, type Cost, type DonePayment, type Person } from '../domain/dawat';
import { formatRupees } from '../domain/money';
import { Button, IconButton } from '../kit/components/Button';
import { Card } from '../kit/components/Card';
import { useConfirm, useToast } from '../kit/components/Feedback';
import { Appear, Avatar, Badge, IconTile, ListRow } from '../kit/components/List';
import { SuccessMark } from '../kit/components/Progress';
import { Screen } from '../kit/components/Screen';
import { EmptyState } from '../kit/components/States';
import { Text } from '../kit/components/Text';
import { Check, Plus, Trash } from '../kit/icons';
import { dayTitle } from '../kit/logic/calendar';
import { useTheme } from '../kit/theme/ThemeProvider';
import { space } from '../kit/theme/tokens';
import { useData } from '../store';
import { openWhatsApp } from '../whatsapp';
import { CostForm } from './CostForm';
import { DawatForm } from './DawatForm';
import { PaymentRow } from './PaymentRow';

export function DawatScreen() {
  const router = useRouter();
  const toast = useToast();
  const confirm = useConfirm();
  const { colors } = useTheme();
  const { data, change } = useData();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [editing, setEditing] = useState(false);
  const [costForm, setCostForm] = useState<{ cost: Cost | null } | null>(null);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const dawat = data.dawats.find((one) => String(one.id) === id);
  if (!dawat) {
    return (
      <Screen title="Dawat" onBack={back}>
        <EmptyState icon={CookingPot} title="This dawat is gone" text="It was deleted, or the link is old." action={{ label: 'All dawats', onPress: back }} />
      </Screen>
    );
  }
  const total = totalSpent(dawat.costs);
  const heads = headsOf(dawat.guests);
  const each = perHead(dawat);
  const state = stateOf(dawat);
  const newCost = () => setCostForm({ cost: null });

  async function remove() {
    if (!dawat || !(await confirm({ title: `Delete ${dawat.name}?`, text: 'Its costs and payments are deleted too. This cannot be undone. Your friends stay.', confirm: 'Delete', danger: true }))) return;
    back();
    if (await change((db) => repository.removeDawat(db, dawat.id))) toast({ text: 'The dawat is deleted.' });
  }

  async function saveCost(draft: Omit<Cost, 'id'>) {
    const old = costForm?.cost;
    setCostForm(null);
    if (await change((db) => repository.saveCost(db, dawat!.id, draft, old?.id))) toast({ text: old ? 'The cost is changed.' : `${draft.purpose} is added.` });
  }

  async function removeCost(cost: Cost) {
    setCostForm(null);
    if (!(await change((db) => repository.removeCost(db, cost.id)))) return;
    toast({ text: `${cost.purpose} is deleted.`, action: { label: 'Undo', onPress: () => void change((db) => repository.saveCost(db, dawat!.id, cost)) } });
  }

  async function removePayment(payment: DonePayment) {
    if (!(await change((db) => repository.removePayment(db, payment.id)))) return;
    toast({ text: 'The payment is open again.', action: { label: 'Undo', onPress: () => void change((db) => repository.restorePayment(db, dawat!.id, payment)) } });
  }

  return (
    <>
      <Screen
        title={dawat.name}
        subtitle={dayTitle(dawat.heldOn)}
        onBack={back}
        actions={
          <>
            <IconButton icon={Pencil} label="Change name, day and guests" on="hero" onPress={() => setEditing(true)} />
            <IconButton icon={Trash} label="Delete this dawat" on="hero" onPress={remove} />
          </>
        }
        hero={
          <View style={{ marginTop: space.s }}>
            <Text testID="total" variant="huge" color={colors.onHero} adjustsFontSizeToFit numberOfLines={1}>{formatRupees(total)}</Text>
            <Text testID="each" color={colors.onHeroMute}>{`${heads} ${heads === 1 ? 'person' : 'people'}${total && each !== null ? `, ${formatRupees(each)} each` : ''}`}</Text>
          </View>
        }
        fab={dawat.costs.length ? { label: 'Add a cost', icon: Plus, onPress: newCost } : undefined}
      >
        {state === 'new' ? (
          <EmptyState icon={Receipt} title="Who paid for what?" text="Add each cost of the evening. The app shows who pays whom, with as few payments as possible." action={{ label: 'Add the first cost', onPress: newCost }} />
        ) : state === 'even' ? (
          <Card style={{ alignItems: 'center' }}>
            <SuccessMark size={72} />
            <Text variant="heading">Everyone is even</Text>
          </Card>
        ) : (
          <Card title="Who pays whom">
            {openPayments(dawat).map((payment) => (
              <Appear key={`${payment.from}-${payment.to}`}>
                <PaymentRow dawat={dawat} payment={payment} />
              </Appear>
            ))}
            <Button
              kind="quiet"
              label="Send the result"
              icon={MessageCircle}
              onPress={() => openWhatsApp(resultMessage(dawat)).catch(() => toast({ tone: 'bad', text: 'WhatsApp could not be opened.' }))}
            />
          </Card>
        )}

        {dawat.costs.length ? (
          <Card title="Costs">
            {dawat.costs.map((cost) => (
              <Appear key={cost.id}>
                <ListRow
                  testID="cost"
                  leading={<Avatar name={nameOf(dawat, cost.friendId)} />}
                  title={cost.purpose}
                  detail={`${nameOf(dawat, cost.friendId)} paid${cost.leftOut.length ? `, for ${sharersOf(dawat, cost).map((guest) => guest.name).join(', ')}` : ''}`}
                  value={formatRupees(cost.amount)}
                  arrow
                  accessibilityLabel={`Change ${cost.purpose}, ${formatRupees(cost.amount)}`}
                  onPress={() => setCostForm({ cost })}
                />
              </Appear>
            ))}
          </Card>
        ) : null}

        {dawat.costs.length ? (
          <Card title="The sum for each">
            {peopleOf(dawat).map((person) => <PersonRow key={person.friendId} person={person} />)}
          </Card>
        ) : (
          <Card title="Guests">
            {dawat.guests.map((guest) => (
              <ListRow key={guest.friendId} leading={<Avatar name={guest.name} />} title={guest.name} detail={guest.heads > 1 ? `Pays for ${guest.heads} people` : undefined} />
            ))}
          </Card>
        )}

        {dawat.payments.length ? (
          <Card title="Already paid">
            {dawat.payments.map((payment) => {
              const text = `${nameOf(dawat, payment.from)} paid ${nameOf(dawat, payment.to)}`;
              return (
                <Appear key={payment.id}>
                  <ListRow
                    testID="done"
                    leading={<IconTile icon={Check} color={colors.good} back={colors.goodSoft} size={38} />}
                    title={text}
                    detail={`${formatRupees(payment.amount)}, ${dayTitle(payment.paidOn)}`}
                    trailing={<IconButton icon={Trash} label={`Remove: ${text} ${formatRupees(payment.amount)}`} onPress={() => removePayment(payment)} />}
                  />
                </Appear>
              );
            })}
          </Card>
        ) : null}
      </Screen>

      <CostForm open={costForm !== null} dawat={dawat} cost={costForm?.cost ?? null} onClose={() => setCostForm(null)} onSave={saveCost} onRemove={removeCost} />
      <DawatForm
        open={editing}
        dawat={dawat}
        onClose={() => setEditing(false)}
        onSave={async (draft) => {
          setEditing(false);
          if (await change(async (db) => void (await repository.saveDawat(db, draft, dawat.id)))) toast({ text: 'The dawat is changed.' });
        }}
      />
    </>
  );
}

/** Shows how the result comes about, so that everybody can believe it. */
function PersonRow({ person }: { person: Person }) {
  const { open } = person;
  return (
    <ListRow
      testID={`person-${person.name}`}
      leading={<Avatar name={person.name} />}
      title={person.heads > 1 ? `${person.name}, ${person.heads} people` : person.name}
      detail={`Share ${formatRupees(person.share)}\nPaid ${formatRupees(person.paid)}`}
      value={open ? formatRupees(Math.abs(open)) : undefined}
      below={<Badge tone={open > 0 ? 'good' : open < 0 ? 'warn' : 'neutral'} label={open > 0 ? 'gets back' : open < 0 ? 'has to pay' : 'even'} />}
    />
  );
}
