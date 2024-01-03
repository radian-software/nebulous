import lodash from "lodash";

export function statePatcher(setState) {
  return (...patches) =>
    setState((state) => {
      state = Object.assign({}, state);
      for (let patch of patches) {
        if (typeof patch === "function") {
          patch = patch(state);
        }
        state = lodash.merge(state, patch);
      }
      return state;
    });
}
