import { Room } from '../classes/Room';

export function requireRole(room: Room, socketId: string, ...allowedRoles: string[]) {
  const participant = room.participants.get(socketId);
  if (!participant || !allowedRoles.includes(participant.role)) {
    throw new Error('PERMISSION_DENIED');
  }
}
