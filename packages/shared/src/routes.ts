const PARKING_REQUESTS = 'parking-requests';

export const parkingRequestRoutes = {
  list: PARKING_REQUESTS,
  item: (id: string) => `${PARKING_REQUESTS}/${id}`,
  status: (id: string) => `${PARKING_REQUESTS}/${id}/status`,
};
