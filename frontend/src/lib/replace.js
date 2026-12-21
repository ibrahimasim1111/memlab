// Helpers for the page replacement screen. The simulation itself runs in the C core;
// these only reshape its output for drawing.

// The core returns one list of steps; with "all" it holds FIFO, LRU, Optimal and Clock one after another.
export function groupByAlgo(result) {
  const groups = [];
  for (const s of result.steps) {
    let g = groups.find((x) => x.algo === s.algo);
    if (!g) groups.push((g = { algo: s.algo, steps: [], faults: 0 }));
    g.steps.push(s);
  }
  for (const g of groups) {
    const r = result.results.find((x) => x.algo === g.algo);
    g.faults = r ? r.faults : g.steps.filter((s) => !s.hit).length;
  }
  return groups;
}

// Predict mode: was the student's guess right?
export function checkGuess(guess, step) {
  if (!step) return false;
  if (guess.hit !== step.hit) return false;
  if (!step.hit && guess.evicted !== undefined) return guess.evicted === step.evicted;
  return true;
}
