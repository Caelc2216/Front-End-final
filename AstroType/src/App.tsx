import Home from './pages/Home'
import Game from './pages/Game'
import Private from './pages/Private'
import Leaderboard from './pages/Leaderboard'
import { Route, Routes } from 'react-router'

function App() {

  return (
    <div>
      <Routes>
        <Route path="/" element={<Home />}/>
        <Route path="/game" element={<Game />}/>
        <Route path="/leaderboard" element={<Leaderboard />}/>
        <Route path="/private" element={<Private />}/>
      </Routes>
    </div>
  )
}

export default App
