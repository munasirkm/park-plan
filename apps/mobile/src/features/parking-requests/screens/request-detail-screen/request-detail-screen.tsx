import type { ParkingRequest } from '@park/shared';
import { router, Stack } from 'expo-router';
import { ScrollView } from 'react-native';
import { isApiError } from '@/api';
import { Banner } from '@/components/banner';
import { Button } from '@/components/button';
import { ScreenContainer } from '@/components/screen-container';
import { StateView } from '@/components/state-view';
import { RequestDetails } from '../../components/request-details';
import { SpotIdDialog } from '../../components/spot-id-dialog';
import { StatusActions } from '../../components/status-actions';
import { StatusBadge } from '../../components/status-badge';
import { useStatusActionFlow } from '../../hooks/use-status-action-flow';
import { useParkingRequest } from '../../queries/use-parking-request';
import { toUserMessage } from '../../utils/error-messages';
import { styles } from './request-detail-screen.styles';

export interface RequestDetailScreenProps {
  id: string;
}

const backToList = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function RequestDetailScreen({ id }: RequestDetailScreenProps) {
  const { data, error, refetch } = useParkingRequest(id);

  if (isApiError(error, 'NOT_FOUND')) {
    return (
      <ScreenContainer>
        <StateView variant="empty" message={toUserMessage(error)}>
          <Button label="Back to list" variant="secondary" onPress={backToList} />
        </StateView>
      </ScreenContainer>
    );
  }

  if (data) {
    return <LoadedRequestDetail request={data} />;
  }

  return (
    <ScreenContainer>
      {error ? (
        <StateView variant="error" message={toUserMessage(error)} onRetry={() => void refetch()} />
      ) : (
        <StateView variant="loading" />
      )}
    </ScreenContainer>
  );
}

function LoadedRequestDetail({ request }: { request: ParkingRequest }) {
  const flow = useStatusActionFlow(request);

  return (
    <ScreenContainer>
      <Stack.Screen options={{ title: request.licensePlate }} />
      <ScrollView contentContainerStyle={styles.content}>
        {flow.feedback && (
          <Banner
            kind={flow.feedback.kind}
            message={flow.feedback.message}
            onDismiss={flow.dismissFeedback}
          />
        )}
        <StatusBadge status={request.status} size="lg" />
        <RequestDetails request={request} />
        <StatusActions status={request.status} onAction={flow.start} disabled={flow.isUpdating} />
      </ScrollView>
      <SpotIdDialog
        visible={flow.isSpotDialogOpen}
        submitting={flow.isUpdating}
        onSubmit={flow.submitSpot}
        onCancel={flow.cancel}
      />
    </ScreenContainer>
  );
}
