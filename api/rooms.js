import { handleRoomsRequest } from '../server/roomsHandler.js';

export default async function handler(req, res) {
  return handleRoomsRequest(req, res);
}
