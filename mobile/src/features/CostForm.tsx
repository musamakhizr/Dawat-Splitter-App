import { useState } from 'react';
import { View } from 'react-native';

import { costProblem, type Cost, type Dawat } from '../domain/dawat';
import { formatRupees } from '../domain/money';
import { parseAmount } from '../domain/number';
import { Button } from '../kit/components/Button';
import { Chips, MultiChips } from '../kit/components/Choices';
import { Field } from '../kit/components/Field';
import { Sheet } from '../kit/components/Sheet';
import { Text } from '../kit/components/Text';
import { useTheme } from '../kit/theme/ThemeProvider';
import { space } from '../kit/theme/tokens';
import { useFresh } from './useFresh';

type Props = {
  open: boolean;
  dawat: Dawat;
  /** The cost to change, or null for a new one. */
  cost: Cost | null;
  onClose: () => void;
  onSave: (cost: Omit<Cost, 'id'>) => void;
  onRemove: (cost: Cost) => void;
};

export function CostForm(props: Props) {
  return <Form key={useFresh(props.open)} {...props} />;
}

function Form({ open, dawat, cost: given, onClose, onSave, onRemove }: Props) {
  const { colors } = useTheme();
  const [cost] = useState(given); // it stays while the sheet slides away
  const [friendId, setFriendId] = useState(cost?.friendId ?? dawat.guests[0]?.friendId ?? 0);
  const [purpose, setPurpose] = useState(cost?.purpose ?? '');
  const [amountText, setAmountText] = useState(cost ? String(cost.amount) : '');
  const [leftOut, setLeftOut] = useState(cost?.leftOut ?? []);
  const [tried, setTried] = useState(false);

  const draft = { friendId, purpose: purpose.trim(), amount: Math.round(parseAmount(amountText)), leftOut };
  const problem = costProblem(draft, dawat.guests);
  const error = (field: string) => (tried && problem?.field === field ? problem.text : null);
  const sharers = dawat.guests.filter((guest) => !leftOut.includes(guest.friendId));
  const heads = sharers.reduce((sum, guest) => sum + guest.heads, 0);

  return (
    <Sheet
      open={open}
      title={cost ? 'Change the cost' : 'New cost'}
      onClose={onClose}
      footer={<Button label="Save the cost" onPress={() => (problem ? setTried(true) : onSave(draft))} />}
    >
      <Field label="For what" placeholder="Biryani" maxLength={60} value={purpose} onChangeText={setPurpose} error={error('purpose')} />
      <Field label="Amount" prefix="Rs" placeholder="0" keyboardType="number-pad" value={amountText} onChangeText={setAmountText} error={error('amount')} />
      <View style={{ gap: space.s }}>
        <Text variant="small" mute>Who paid?</Text>
        <Chips label="Who paid?" options={dawat.guests.map((guest) => ({ value: guest.friendId, label: guest.name }))} value={friendId} onChange={setFriendId} />
      </View>
      <View style={{ gap: space.s }}>
        <Text variant="small" mute>Who shares it?</Text>
        <MultiChips
          label="Who shares it?"
          options={dawat.guests.map((guest) => ({ value: guest.friendId, label: guest.name }))}
          values={sharers.map((guest) => guest.friendId)}
          onChange={(chosen) => setLeftOut(dawat.guests.filter((guest) => !chosen.includes(guest.friendId)).map((guest) => guest.friendId))}
        />
        {error('sharers') ? <Text variant="small" color={colors.bad} accessibilityRole="alert">{error('sharers')}</Text> : null}
        {draft.amount > 0 && heads > 0 ? <Text testID="each-share" variant="small" mute>{`${formatRupees(draft.amount / heads)} for each of ${heads} ${heads === 1 ? 'person' : 'people'}`}</Text> : null}
      </View>
      {cost ? <Button kind="danger" label="Delete this cost" onPress={() => onRemove(cost)} /> : null}
    </Sheet>
  );
}
