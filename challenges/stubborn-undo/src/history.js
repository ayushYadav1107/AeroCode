export function createHistory(initial) {
  const past = [];
  const future = [];
  let present = initial;

  return {
    current: () => present,

    commit(next) {
      past.push(present);
      future.length = 0;
      present = next;
    },

    undo() {
      if (past.length === 0) return;
      future.push(present);
      present = past.pop();
    },

    redo() {
      if (future.length === 0) return;
      past.push(present);
      present = future.pop();
    },
  };
}
