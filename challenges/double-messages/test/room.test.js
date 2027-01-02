import assert from "node:assert/strict";
import test from "node:test";
import { createConnection } from "../src/connection.js";
import { enterRoom } from "../src/room.js";

function setup() {
  const connection = createConnection();
  const pings = [];
  return {
    connection,
    pings,
    enter: (room) => enterRoom(connection, room, (text) => pings.push(text)),
    say: (room, text) => connection.receive("message", { room, from: "Kim", text }),
  };
}

test("pings for a message in the room", () => {
  const { enter, say, pings } = setup();
  enter("general");
  say("general", "hi");
  assert.deepEqual(pings, ["Kim: hi"]);
});

test("ignores other rooms", () => {
  const { enter, say, pings } = setup();
  enter("general");
  say("random", "psst");
  assert.deepEqual(pings, []);
});

test("can be in two rooms at once", () => {
  const { enter, say, pings } = setup();
  enter("general");
  enter("random");
  say("random", "hello");
  assert.deepEqual(pings, ["Kim: hello"]);
});

test("stays quiet after leaving", () => {
  const { enter, say, pings } = setup();
  const leave = enter("general");
  leave();
  say("general", "anyone here?");
  assert.deepEqual(pings, []);
});

test("coming back gives one ping per message", () => {
  const { enter, say, pings } = setup();
  enter("general")();
  enter("general")();
  enter("general");
  say("general", "welcome back");
  assert.deepEqual(pings, ["Kim: welcome back"]);
});

test("leaves no listeners behind", () => {
  const { connection, enter } = setup();
  for (let visit = 0; visit < 50; visit += 1) enter("general")();
  assert.equal(connection.listenerCount("message"), 0);
});
