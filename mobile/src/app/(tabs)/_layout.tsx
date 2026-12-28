import CookingPot from 'lucide-react-native/icons/cooking-pot';
import Users from 'lucide-react-native/icons/users';

import { AppTabs } from '../../kit/components/AppTabs';
import { Settings } from '../../kit/icons';

export default function TabsLayout() {
  return (
    <AppTabs
      tabs={[
        { name: 'index', href: '/', label: 'Dawats', icon: CookingPot },
        { name: 'friends', href: '/friends', label: 'Friends', icon: Users },
        { name: 'settings', href: '/settings', label: 'Settings', icon: Settings },
      ]}
    />
  );
}
