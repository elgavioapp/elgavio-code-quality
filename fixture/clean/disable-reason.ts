export const looselyEqual = (left: unknown, right: unknown) =>
  // oxlint-disable-next-line eslint/eqeqeq -- the fixture's one loose comparison
  left == right;
