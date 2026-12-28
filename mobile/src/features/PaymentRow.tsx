import MessageCircle from 'lucide-react-native/icons/message-circle';
import { StyleSheet, View } from 'react-native';

import * as repository from '../data/dawatRepository';
import { askMessage, nameOf, type Dawat } from '../domain/dawat';
import { formatRupees } from '../domain/money';
import type { Payment } from '../domain/settle';
import { Button, IconButton } from '../kit/components/Button';
import { useToast } from '../kit/components/Feedback';
import { Text } from '../kit/components/Text';
import { Check } from '../kit/icons';
import { useTheme } from '../kit/theme/ThemeProvider';
import { radius, space } from '../kit/theme/tokens';
import { useToday } from '../kit/useToday';
import { useData } from '../store';
import { openWhatsApp } from '../whatsapp';

/** One open payment, with a way to ask for it and a way to tick it off. `showDawat`: rows of several dawats stand together. */
export function PaymentRow({ dawat, payment, showDawat }: { dawat: Dawat; payment: Payment; showDawat?: boolean }) {
  const { colors } = useTheme();
  const { change } = useData();
  const toast = useToast();
  const today = useToday();
  const from = nameOf(dawat, payment.from);
  const to = nameOf(dawat, payment.to);
  const where = showDawat ? `, ${dawat.name}` : '';

  async function pay() {
    if (await change((db) => repository.pay(db, dawat.id, payment, today))) toast({ text: `${from} has paid ${to}.` });
  }

  return (
    <View testID="payment" style={[styles.row, { backgroundColor: colors.linkSoft }]}>
      <View style={{ flex: 1 }}>
        <Text>
          <Text variant="strong">{from}</Text> pays <Text variant="strong">{to}</Text>
        </Text>
        <Text variant="heading">{formatRupees(payment.amount)}</Text>
        {showDawat ? <Text variant="small" mute numberOfLines={1}>{dawat.name}</Text> : null}
      </View>
      <IconButton icon={MessageCircle} label={`Ask ${from} in WhatsApp${where}`} onPress={() => openWhatsApp(askMessage(dawat, payment)).catch(() => toast({ tone: 'bad', text: 'WhatsApp could not be opened.' }))} />
      <Button small icon={Check} label="Paid" accessibilityLabel={`${from} paid ${to}${where}`} onPress={pay} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.s, borderRadius: radius.m, paddingVertical: space.m, paddingHorizontal: space.m },
});
