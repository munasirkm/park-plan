import { PARKING_STATUS_LABELS, type ParkingStatus } from '@park/shared';
import { router, Stack } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Banner } from '@/components/banner';
import { Button } from '@/components/button';
import { ScreenContainer } from '@/components/screen-container';
import { StateView } from '@/components/state-view';
import { RequestList } from '../../components/request-list';
import { StatusFilter } from '../../components/status-filter';
import { useParkingRequests } from '../../queries/use-parking-requests';
import { toUserMessage } from '../../utils/error-messages';

const openRequest = (id: string) => router.push({ pathname: '/requests/[id]', params: { id } });

const emptyMessageFor = (status: ParkingStatus | undefined) =>
  status ? `No ${PARKING_STATUS_LABELS[status].toLowerCase()} requests` : 'No parking requests';

export function RequestListScreen() {
  const [status, setStatus] = useState<ParkingStatus | undefined>();
  const [dismissedError, setDismissedError] = useState<Error | null>(null);
  const { data, error, isRefetching, refetch } = useParkingRequests(status);
  const refresh = () => void refetch();
  const refreshError = data && error !== dismissedError ? error : null;

  let content: ReactNode;
  if (data) {
    content = (
      <RequestList
        requests={data}
        onSelect={openRequest}
        refreshing={isRefetching}
        onRefresh={refresh}
        emptyMessage={emptyMessageFor(status)}
      />
    );
  } else if (error) {
    content = <StateView variant="error" message={toUserMessage(error)} onRetry={refresh} />;
  } else {
    content = <StateView variant="loading" />;
  }

  return (
    <ScreenContainer>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Button label="Refresh" variant="secondary" loading={isRefetching} onPress={refresh} />
          ),
        }}
      />
      {refreshError && (
        <Banner
          kind="error"
          message={toUserMessage(refreshError)}
          onDismiss={() => setDismissedError(refreshError)}
        />
      )}
      <StatusFilter value={status} onChange={setStatus} />
      {content}
    </ScreenContainer>
  );
}
