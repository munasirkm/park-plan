import type { UpdateStatusInput } from '@park/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '@/api/errors';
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
      if (
        error instanceof ApiError &&
        (error.code === 'INVALID_TRANSITION' || error.code === 'NOT_FOUND')
      ) {
        void queryClient.invalidateQueries({ queryKey: parkingRequestKeys.detail(id) });
        void queryClient.invalidateQueries({ queryKey: parkingRequestKeys.lists() });
      }
    },
  });
}
