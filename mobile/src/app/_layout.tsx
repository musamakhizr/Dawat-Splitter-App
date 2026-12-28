import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import CookingPot from 'lucide-react-native/icons/cooking-pot';
import HandCoins from 'lucide-react-native/icons/hand-coins';
import MessageCircle from 'lucide-react-native/icons/message-circle';

import { brand } from '../brand';
import { DATABASE_NAME, prepareDatabase, TABLES } from '../data/database';
import { KitProvider } from '../kit/KitProvider';
import { WelcomeGate } from '../kit/screens/WelcomeGate';
import { DataProvider, useData } from '../store';

const PAGES = [
  { icon: CookingPot, title: 'Who paid for the biryani?', text: 'Write down who came and who paid for what. Families and costs for only a few people are no problem.' },
  { icon: HandCoins, title: 'As few payments as possible', text: 'The app finds out who pays whom, in whole rupees. You tick off what is done.' },
  { icon: MessageCircle, title: 'One message for the group', text: 'Send the result in WhatsApp. No account, and nothing else leaves your phone.' },
];

export default function RootLayout() {
  return (
    <KitProvider brand={brand}>
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={prepareDatabase}>
        <DataProvider>
          <Pages />
        </DataProvider>
      </SQLiteProvider>
    </KitProvider>
  );
}

function Pages() {
  const { data, change } = useData();
  // "Start" may only remove invented examples, never the data of somebody who comes from version 1.
  return (
    <WelcomeGate pages={PAGES} tables={data.onlyExamples ? TABLES : []} change={change}>
      <Stack screenOptions={{ headerShown: false }} />
    </WelcomeGate>
  );
}
