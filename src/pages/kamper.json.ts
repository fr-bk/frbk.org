import matches from "../../data/kamper.json";

// Behald den offentlege adressa utan å sjekke inn to kopiar av terminlista.
export const prerender = true;
export const GET = () => Response.json(matches);
