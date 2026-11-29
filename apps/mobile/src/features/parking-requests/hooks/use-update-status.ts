import type { UpdateStatusInput } from '@park/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isApiError } from '@/api/errors';
import { updateParkingRequestStatus } from '@/api/parking-requests';
import { parkingRequestKeys } from './query-keys';

export interface UpdateStatusVariables {
  id: string;
  input: UpdateStatusInput;
}

export function useUpdateStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, input }: UpdateStatusVariables) => updateParkingRequestStatus(id, input),
    onSuccess: (updated) => {
      queryClient.setQueryData(parkingRequestKeys.detail(updated.id), updated);
      void queryClient.invalidateQueries({ queryKey: parkingRequestKeys.lists() });
    },
    onError: (error, { id }) => {
      if (isApiError(error, 'INVALID_TRANSITION') || isApiError(error, 'NOT_FOUND')) {
        void queryClient.invalidateQueries({ queryKey: parkingRequestKeys.detail(id) });
        void queryClient.invalidateQueries({ queryKey: parkingRequestKeys.lists() });
      }
    },
  });
}
