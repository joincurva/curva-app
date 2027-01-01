/** Words on the welcome screen's pinned next step. Kept here so the promise stays honest and testable. */
export function continueLabel(picked: number, signedIn: boolean): { button: string; hint: string } {
  const who = picked === 1 ? "1 pick" : `${picked} picks`;
  if (signedIn) return { button: `Done · following ${picked}`, hint: `Curva will watch ${who} for new sales.` };
  return { button: `Continue · ${who}`, hint: "Next: see when their sales open. Free." };
}
