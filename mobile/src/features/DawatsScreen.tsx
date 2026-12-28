import { useRouter } from 'expo-router';
import CookingPot from 'lucide-react-native/icons/cooking-pot';
import { useState } from 'react';
import { View } from 'react-native';

import * as repository from '../data/dawatRepository';
import { findDawats, headsOf, openPayments, sortDawats, totalSpent } from '../domain/dawat';
import { formatRupees } from '../domain/money';
import { Card } from '../kit/components/Card';
import { SearchField } from '../kit/components/Field';
import { IconTile, ListRow } from '../kit/components/List';
import { Screen } from '../kit/components/Screen';
import { EmptyState } from '../kit/components/States';
import { Text } from '../kit/components/Text';
import { Plus, Search } from '../kit/icons';
import { dayTitle } from '../kit/logic/calendar';
import { useTheme } from '../kit/theme/ThemeProvider';
import { useData } from '../store';
import { DawatForm } from './DawatForm';
import { StateBadge } from './StateBadge';

/** With fewer dawats a search field is only in the way. */
const SEARCH_FROM = 5;

export function DawatsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { data, change } = useData();
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const { dawats } = data;
  const open = dawats.flatMap(openPayments);
  const shown = sortDawats(findDawats(dawats, search));

  return (
    <>
      <Screen
        title="Dawat splitter"
        hero={
          dawats.length ? (
            <View>
              <Text variant="small" color={colors.onHeroMute}>Still to be paid</Text>
              <Text testID="open-total" variant="huge" color={colors.onHero} adjustsFontSizeToFit numberOfLines={1}>{formatRupees(totalSpent(open))}</Text>
              <Text testID="open-count" variant="small" color={colors.onHeroMute}>
                {open.length ? `${open.length} ${open.length === 1 ? 'payment' : 'payments'} between friends` : 'Everyone is even.'}
              </Text>
            </View>
          ) : null
        }
        fab={{ label: 'New dawat', icon: Plus, onPress: () => setAdding(true) }}
        list={{
          data: shown,
          keyOf: (dawat) => String(dawat.id),
          renderItem: ({ item: dawat }) => {
            const heads = headsOf(dawat.guests);
            return (
              <Card accessibilityLabel={`Open ${dawat.name}`} onPress={() => router.push(`/dawat/${dawat.id}`)}>
                <ListRow
                  leading={<IconTile icon={CookingPot} />}
                  title={dawat.name}
                  detail={`${dayTitle(dawat.heldOn)}\n${heads} ${heads === 1 ? 'person' : 'people'}`}
                  value={formatRupees(totalSpent(dawat.costs))}
                  below={<StateBadge dawat={dawat} />}
                />
              </Card>
            );
          },
          empty: dawats.length ? (
            <EmptyState icon={Search} title="Nothing found" text="No dawat, guest or cost has these words." />
          ) : (
            <EmptyState icon={CookingPot} title="No dawats yet" text="Write down who came and who paid. The app finds out who pays whom." />
          ),
        }}
      >
        {dawats.length >= SEARCH_FROM ? <SearchField label="Search a dawat, a guest or a cost" value={search} onChange={setSearch} /> : null}
      </Screen>
      <DawatForm
        open={adding}
        onClose={() => setAdding(false)}
        onSave={async (draft) => {
          setAdding(false);
          let id = 0;
          if (await change(async (db) => void (id = await repository.saveDawat(db, draft)))) router.push(`/dawat/${id}`);
        }}
      />
    </>
  );
}
