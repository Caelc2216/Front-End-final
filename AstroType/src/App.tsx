import Home from './pages/Home'
import Game from './pages/Game'
import Private from './pages/Private'
import Leaderboard from './pages/Leaderboard'
import { Route, Routes } from 'react-router'
import Match from './pages/Match'
import { ProtectedRoute } from './components/ProtectedRoute'
import Profile from './pages/Profile'

function App() {

  return (
    <div>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/game" element={<Game />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/private" element={<Private />} />
        <Route path="/match" element={<Match />} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      </Routes>
    </div>
  )
}

export default App
