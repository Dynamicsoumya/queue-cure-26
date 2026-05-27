import { useState, useEffect } from 'react'
import { socket } from '../socket'
import api from '../api'

export function useQueue() {
  const [queueState, setQueueState] = useState(null)
  const [connected, setConnected] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Fetch initial state from REST
    api.get('/queue/state')
      .then(res => {
        setQueueState(res.data.data)
        setLoading(false)
      })
      .catch(() => setLoading(false))

    // Socket: live updates — the 40% criteria
    socket.on('connect', () => setConnected(true))
    socket.on('disconnect', () => setConnected(false))
    socket.on('queue-updated', (state) => {
      setQueueState(state)
    })

    setConnected(socket.connected)

    return () => {
      socket.off('connect')
      socket.off('disconnect')
      socket.off('queue-updated')
    }
  }, [])

  return { queueState, setQueueState, connected, loading }
}
