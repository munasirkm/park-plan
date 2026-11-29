import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { queryClient } from '@/api/query-client';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <Stack>
          <Stack.Screen name="index" options={{ title: 'Parking requests' }} />
          <Stack.Screen name="requests/[id]" options={{ title: 'Parking request' }} />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
