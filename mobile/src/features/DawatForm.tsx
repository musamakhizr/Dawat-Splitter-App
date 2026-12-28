import { useState } from 'react';
import { View } from 'react-native';

import { dawatProblem, isInvolved, MOST_HEADS, sortDawats, type Dawat, type DawatDraft } from '../domain/dawat';
import { Button } from '../kit/components/Button';
import { DateField } from '../kit/components/Calendar';
import { MultiChips, NumberStepper } from '../kit/components/Choices';
import { Field } from '../kit/components/Field';
import { Sheet } from '../kit/components/Sheet';
import { Collapsible } from '../kit/components/States';
import { Text } from '../kit/components/Text';
import { Plus } from '../kit/icons';
import { useTheme } from '../kit/theme/ThemeProvider';
import { space } from '../kit/theme/tokens';
import { useToday } from '../kit/useToday';
import { useData } from '../store';
import { useFresh } from './useFresh';

/** `dawat` is the one to change. Without it the form is for a new one. */
type Props = { open: boolean; dawat?: Dawat; onClose: () => void; onSave: (draft: DawatDraft) => void };

export function DawatForm(props: Props) {
  return <Form key={useFresh(props.open)} {...props} />;
}

function Form({ open, dawat, onClose, onSave }: Props) {
  const { colors } = useTheme();
  const { data } = useData();
  const today = useToday();
  // Most people eat with the same friends again.
  const latest = [...data.dawats].sort((a, b) => b.id - a.id)[0];
  const [name, setName] = useState(dawat?.name ?? '');
  const [heldOn, setHeldOn] = useState(dawat?.heldOn ?? today);
  const [guests, setGuests] = useState((dawat ?? latest)?.guests.map(({ name: guest, heads }) => ({ name: guest, heads })) ?? []);
  const [names, setNames] = useState(data.friends.map((friend) => friend.name));
  const [newName, setNewName] = useState('');
  const [hint, setHint] = useState<string | null>(null);
  const [tried, setTried] = useState(false);

  const draft: DawatDraft = { name: name.trim(), heldOn, guests };
  const problem = dawatProblem(draft);

  function choose(chosen: string[]) {
    const stuck = dawat?.guests.find((guest) => !chosen.includes(guest.name) && isInvolved(dawat, guest.friendId));
    if (stuck) return setHint(`${stuck.name} is part of a cost or a payment. Remove that first.`);
    setHint(null);
    setGuests(chosen.map((guest) => guests.find((old) => old.name === guest) ?? { name: guest, heads: 1 }));
  }

  function addFriend() {
    const text = newName.trim();
    if (!text) return;
    const known = names.find((friend) => friend.toLowerCase() === text.toLowerCase());
    if (known && guests.some((guest) => guest.name === known)) return setHint(`${known} is already in the list. Add a last name.`);
    if (!known) setNames([...names, text]);
    choose([...guests.map((guest) => guest.name), known ?? text]);
    setNewName('');
  }

  return (
    <Sheet
      open={open}
      title={dawat ? 'Change the dawat' : 'New dawat'}
      onClose={onClose}
      footer={<Button label={dawat ? 'Save the changes' : 'Start the dawat'} onPress={() => (problem ? setTried(true) : onSave(draft))} />}
    >
      <Field label="Name of the dawat" placeholder="Dinner on the roof" maxLength={60} value={name} onChangeText={setName} error={tried && problem?.field === 'name' ? problem.text : null} />
      <DateField label="Day" value={heldOn} today={today} onChange={setHeldOn} />
      <View style={{ gap: space.s }}>
        <Text variant="small" mute>Who is there?</Text>
        {names.length ? <MultiChips label="Guests" options={names.map((value) => ({ value, label: value }))} values={guests.map((guest) => guest.name)} onChange={choose} /> : null}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.s }}>
          <Field label="New friend" hideLabel placeholder="Add a name" autoCapitalize="words" maxLength={40} returnKeyType="done" submitBehavior="submit" value={newName} onChangeText={setNewName} onSubmitEditing={addFriend} style={{ flex: 1 }} />
          <Button kind="quiet" icon={Plus} label="Add" accessibilityLabel="Add friend" onPress={addFriend} />
        </View>
        {hint || (tried && problem?.field === 'guests') ? <Text variant="small" color={colors.bad} accessibilityRole="alert">{hint ?? problem?.text}</Text> : null}
      </View>
      {guests.length ? (
        <Collapsible title="Somebody pays for a family?" startOpen={guests.some((guest) => guest.heads > 1)}>
          {guests.map((guest) => (
            <NumberStepper
              key={guest.name}
              label={guest.name}
              value={guest.heads}
              min={1}
              max={MOST_HEADS}
              format={(value) => (value === 1 ? '1 person' : `${value} people`)}
              onChange={(heads) => setGuests(guests.map((other) => (other === guest ? { ...guest, heads } : other)))}
            />
          ))}
        </Collapsible>
      ) : null}
    </Sheet>
  );
}
