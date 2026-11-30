import { app } from '@azure/functions';
import { parkingRequestRoutes } from '@park/shared';
import { handlers } from '../handlers';

const { parkingRequests } = handlers;

const route = parkingRequestRoutes.list;
const item = parkingRequestRoutes.item('{id}');
const status = parkingRequestRoutes.status('{id}');

app.http('listParkingRequests', {
  methods: ['GET'],
  route: route,
  authLevel: 'anonymous',
  handler: parkingRequests.listParkingRequests,
});

app.http('createParkingRequest', {
  methods: ['POST'],
  route: route,
  authLevel: 'anonymous',
  handler: parkingRequests.createParkingRequest,
});

app.http('getParkingRequest', {
  methods: ['GET'],
  route: item,
  authLevel: 'anonymous',
  handler: parkingRequests.getParkingRequest,
});

app.http('deleteParkingRequest', {
  methods: ['DELETE'],
  route: item,
  authLevel: 'anonymous',
  handler: parkingRequests.deleteParkingRequest,
});

app.http('updateParkingRequestStatus', {
  methods: ['PATCH'],
  route: status,
  authLevel: 'anonymous',
  handler: parkingRequests.updateParkingRequestStatus,
});
