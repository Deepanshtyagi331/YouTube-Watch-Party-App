export class Participant {
  id: string; // socketId
  username: string;
  role: 'host' | 'moderator' | 'participant';

  constructor(id: string, username: string, role: 'host' | 'moderator' | 'participant') {
    this.id = id;
    this.username = username;
    this.role = role;
  }
}
