import React from 'react';
import { RoomProvider, useRoom } from './context/RoomContext';
import Home from './pages/Home';
import Room from './pages/Room';

const AppContent: React.FC = () => {
  const { joined } = useRoom();
  return joined ? <Room /> : <Home />;
};

function App() {
  return (
    <RoomProvider>
      <AppContent />
    </RoomProvider>
  );
}

export default App;
