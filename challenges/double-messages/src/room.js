function listenTo(room, onPing) {
  return (message) => {
    if (message.room === room) onPing(`${message.from}: ${message.text}`);
  };
}

/** Starts listening to a room. Call the function it returns to stop. */
export function enterRoom(connection, room, onPing) {
  connection.on("message", listenTo(room, onPing));

  return function leave() {
    connection.off("message", listenTo(room, onPing));
  };
}
