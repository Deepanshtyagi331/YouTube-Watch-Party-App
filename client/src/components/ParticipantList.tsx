import React from 'react';
import { useRoom } from '../context/RoomContext';

export const ParticipantList: React.FC = () => {
  const { participants, role, userId, assignRole, removeParticipant } = useRoom();

  const isHost = role === 'host';

  return (
    <div className="participants-panel">
      <h3 className="panel-title">
        Party Members <span className="badge-count">{participants.length}</span>
      </h3>
      <ul className="participants-list">
        {participants.map((p) => {
          const isCurrentUser = p.id === userId;
          
          return (
            <li key={p.id} className={`participant-item ${isCurrentUser ? 'current-user' : ''}`}>
              <div className="participant-info">
                <span className="participant-name">
                  {p.username} {isCurrentUser && <span className="self-tag">(You)</span>}
                </span>
                <span className={`role-badge role-${p.role}`}>
                  {p.role}
                </span>
              </div>

              {/* Host management controls (cannot edit self) */}
              {isHost && !isCurrentUser && (
                <div className="participant-actions">
                  <select
                    value={p.role}
                    onChange={(e) => assignRole(p.id, e.target.value as any)}
                    className="role-selector"
                  >
                    <option value="participant">Participant</option>
                    <option value="moderator">Moderator</option>
                    <option value="host">Transfer Host</option>
                  </select>
                  <button
                    onClick={() => removeParticipant(p.id)}
                    className="kick-btn"
                    title="Kick user from room"
                  >
                    ✕
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
export default ParticipantList;
