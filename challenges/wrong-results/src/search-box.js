/** Searches while you type. `findHotels` asks the server. */
export function createSearchBox(findHotels) {
  const state = { text: "", hotels: [], status: "idle" };

  return {
    state,

    async type(text) {
      state.text = text;
      if (text.trim() === "") {
        state.hotels = [];
        state.status = "idle";
        return;
      }

      state.status = "searching";
      const hotels = await findHotels(text);
      state.hotels = hotels;
      state.status = hotels.length > 0 ? "found" : "nothing found";
    },
  };
}
