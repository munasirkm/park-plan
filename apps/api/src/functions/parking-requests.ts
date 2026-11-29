import { app } from '@azure/functions';
import { parkingRequestHandlers as handlers } from '../composition-root';

const route = 'parking-requests';
const item = `${route}/{id}`;
const status = `${item}/status`;

app.http('listParkingRequests', {
  methods: ['GET'],
  route: route,
  authLevel: 'anonymous',
  handler: handlers.listParkingRequests,
});

app.http('createParkingRequest', {
  methods: ['POST'],
  route: route,
  authLevel: 'anonymous',
  handler: handlers.createParkingRequest,
});

app.http('getParkingRequest', {
  methods: ['GET'],
  route: item,
  authLevel: 'anonymous',
  handler: handlers.getParkingRequest,
});

app.http('deleteParkingRequest', {
  methods: ['DELETE'],
  route: item,
  authLevel: 'anonymous',
  handler: handlers.deleteParkingRequest,
});

app.http('updateParkingRequestStatus', {
  methods: ['PATCH'],
  route: status,
  authLevel: 'anonymous',
  handler: handlers.updateParkingRequestStatus,
});
