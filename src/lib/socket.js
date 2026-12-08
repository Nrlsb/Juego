import { io } from 'socket.io-client';

let socketInstance = null;

export function getSocket() {
  if (!socketInstance) {
    const serverUrl = import.meta.env.VITE_SOCKET_URL?.trim();
    const options = {
      autoConnect: false,
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    };
    socketInstance = serverUrl ? io(serverUrl, options) : io(options);
  }
  return socketInstance;
}

export function connectSocket(timeoutMs = 5000) {
  const socket = getSocket();
  if (socket.connected) return Promise.resolve(socket);

  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => {
      cleanup();
      reject(
        new Error(
          'No se pudo conectar al servidor multijugador. Verificá que "npm run server" esté ejecutándose.'
        )
      );
    }, timeoutMs);

    const onConnect = () => {
      cleanup();
      resolve(socket);
    };

    const onError = () => {
      cleanup();
      reject(
        new Error(
          'No se pudo conectar al servidor multijugador. Verificá que "npm run server" esté ejecutándose.'
        )
      );
    };

    const cleanup = () => {
      window.clearTimeout(timer);
      socket.off('connect', onConnect);
      socket.off('connect_error', onError);
    };

    socket.on('connect', onConnect);
    socket.on('connect_error', onError);
    socket.connect();
  });
}
