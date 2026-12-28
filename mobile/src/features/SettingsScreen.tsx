import { TABLES } from '../data/database';
import { Screen } from '../kit/components/Screen';
import { AboutCard, AppearanceCard, DataCard } from '../kit/screens/SettingsParts';
import { useData } from '../store';

export function SettingsScreen() {
  const { change } = useData();
  return (
    <Screen title="Settings">
      <AppearanceCard />
      <DataCard tables={TABLES} change={change} />
      <AboutCard
        privacy="Your dawats and the names of your friends are saved only on this phone. The app has no account, no advertising and no tracking, and it never moves money. A message leaves the phone only when you send it in WhatsApp yourself."
        help={[
          { question: 'How does it find the payments?', answer: 'Everybody carries a share. Who paid more gets money back, who paid less pays. The app looks for the way with the fewest payments.' },
          { question: 'Somebody did not eat the meat', answer: 'Open the cost and tap the name under “Who shares it?”. The others share it.' },
          { question: 'A friend came with the family', answer: 'Open the dawat, then the pencil, and choose how many people this friend pays for.' },
          { question: 'What if a cost was forgotten?', answer: 'Add it later. Payments that were made still count, and the app shows only what is left.' },
        ]}
      />
    </Screen>
  );
}
